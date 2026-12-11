// Aegis dock firmware for an ESP32 DevKitC (Arduino). Pins come from src/data/wiring.js (a proposed map:
// confirm on the bench). The rules live in lib/aegis_core and are tested on a PC with `pio test -e native`;
// this file only connects them to pins, Wi-Fi and the relay. Nothing here has run on hardware yet.
#include <Arduino.h>
#include <WiFi.h>
#include <Wire.h>
#include <Preferences.h>
#include <ESP32Servo.h>
#include <HX711.h>
#include <Adafruit_PN532.h>
#include <ArduinoJson.h>
#include <WebSocketsClient.h>
#include <time.h>
#include "config.h"
#include "swap.h"
#include "ntag424.h"

using namespace aegis;

// ---- pins (wiring.js w4, w7 to w9, w11; w10's arm servos on 16 and 17 are not in this CAD) ----
constexpr int LIFT_STEP = 25, LIFT_DIR = 26, CAR_STEP = 27, CAR_DIR = 14, DRV_EN = 13;
constexpr int SDA_PIN = 21, SCL_PIN = 22, HX_DT = 34, HX_SCK = 32;
constexpr int STOP_BOTTOM = 33, STOP_TOP = 19, RELEASE = 18;
constexpr int STEP_HALF_US = 200;  // 400 us a step: 209 mm of lift in about 34 s. Tune on the bench.
#ifndef AEGIS_CAROUSEL_BY_HAND
#define AEGIS_CAROUSEL_BY_HAND 1   // the first build has no carousel motor
#endif
// Per-dock settings, explained in config.example.h.
#ifndef AEGIS_TAG_MM
#define AEGIS_TAG_MM 82
#endif
#ifndef AEGIS_LEAD_MM
#define AEGIS_LEAD_MM 8
#endif
#ifndef AEGIS_FINGER_REST
#define AEGIS_FINGER_REST 90
#endif
#ifndef AEGIS_DOCK_CODE
#define AEGIS_DOCK_CODE ""   // the relay refuses a dock with no code
#endif
#ifndef AEGIS_FINGER_DIR
#define AEGIS_FINGER_DIR 1
#endif
static_assert(AEGIS_TAG_MM >= 72 && AEGIS_TAG_MM <= 92, "AEGIS_TAG_MM must be 72 to 92");
static_assert(AEGIS_LEAD_MM == 8 || AEGIS_LEAD_MM == 2, "AEGIS_LEAD_MM must be 8 or 2");
static_assert(AEGIS_FINGER_REST >= 60 && AEGIS_FINGER_REST <= 120, "AEGIS_FINGER_REST must be 60 to 120");
static_assert(AEGIS_FINGER_DIR == 1 || AEGIS_FINGER_DIR == -1, "AEGIS_FINGER_DIR must be 1 or -1");
static long steps(int mm) { return liftSteps(mm, AEGIS_LEAD_MM); }
// Rail monitors: a 10k/3k3 divider for 5 V and a 33k/6k8 divider for 12 V. PROPOSED pins, not in wiring.js yet. Unwired they read
// near 0 V, so the dock refuses with `brownout` instead of assuming the rails are fine.
constexpr int V5_PIN = 36, V12_PIN = 39;

Servo release;
HX711 scale;
Adafruit_PN532 nfc(-1, -1);  // I2C, no IRQ/reset pins
WebSocketsClient ws;
Preferences prefs;
static uint8_t key[64];
static size_t keyLen = 0;
static uint32_t seq = 0;
static int carouselDeg = 0;
static long liftPos = -1;  // steps above the bottom switch, -1 until it has been found
static bool busy = false;
static String inbox;  // one message, handled in loop(): a swap calls ws.loop() itself, which must not happen inside its callback
static bool linkOk = false;
static int64_t bootEpoch = 0;
static bool keyOk = false;
static bool linkAllowed = false;
static uint32_t swapT0 = 0;

// Moves take up to half a minute, so keep the link alive and current while they run.
static void pump() {
  static uint32_t last = 0;
  if (linkOk && millis() - last > 100) { last = millis(); ws.loop(); }
}
// Steps until `steps` are done or `stopPin` closes. Returns the steps taken. The driver stays on: there is no brake, and an unpowered
// 8 mm screw may let the lift creep or fall.
static long stepUntil(int stepPin, int dirPin, bool up, long steps, int stopPin) {
  digitalWrite(dirPin, up); digitalWrite(DRV_EN, LOW);
  long i = 0;
  for (; i < steps && (stopPin < 0 || digitalRead(stopPin) == HIGH); i++) {
    digitalWrite(stepPin, HIGH); delayMicroseconds(STEP_HALF_US); digitalWrite(stepPin, LOW); delayMicroseconds(STEP_HALF_US);
    pump();
  }
  return i;
}

static void say(const char* step);  // tells the relay which move is starting

struct EspHw : Hw {
  bool carouselTo(int deg) override {
    say("carousel");
    if (AEGIS_CAROUSEL_BY_HAND) {  // no motor and no position sensor: a person turns it and says so. The tag check catches a wrong slot.
      while (Serial.available()) Serial.read();
      Serial.printf("Turn the carousel until slot %d is over the lift, take your hands away, then press Enter.\n", deg / kSlotDeg);
      for (uint32_t t0 = millis(); millis() - t0 < 60000; delay(10)) { pump(); int ch = Serial.read(); if (ch == '\n' || ch == '\r') return true; }
      return false;
    }
    long d = carouselSteps(deg) - carouselSteps(carouselDeg);
    stepUntil(CAR_STEP, CAR_DIR, d >= 0, labs(d), -1);
    digitalWrite(DRV_EN, HIGH);
    carouselDeg = deg;
    return true;
  }
  bool liftTo(int mm) override {
    if (mm > 0) say(mm >= kLiftFullMm ? "endstop" : "lift");
    if (mm <= 0) {
      stepUntil(LIFT_STEP, LIFT_DIR, false, steps(kLiftFullMm + 5), STOP_BOTTOM);
      if (digitalRead(STOP_BOTTOM) != LOW) { liftPos = -1; return false; }
      liftPos = 0; digitalWrite(DRV_EN, HIGH);
      delay(500); if (scale.wait_ready_timeout(1000)) scale.tare();
      return true;
    }
    if (liftPos < 0) return false;  // height unknown
    bool full = mm >= kLiftFullMm;
    long d = steps(mm) - liftPos, n = labs(d) + (full ? steps(2) : 0);  // 2 mm to find the top switch
    long done = stepUntil(LIFT_STEP, LIFT_DIR, d >= 0, n, d >= 0 ? STOP_TOP : STOP_BOTTOM);
    if (d >= 0 && topStop()) liftPos = steps(kLiftFullMm);  // a closed switch is better than a step count
    else if (d < 0 && done < n) liftPos = 0;
    else liftPos += d >= 0 ? done : -done;
    return full ? topStop() : done == n;  // a switch that came early, or not at all, is a jam
  }
  bool topStop() override { return digitalRead(STOP_TOP) == LOW; }
  // Reads the NTAG 424 DNA's NDEF file with ISO 7816 commands, checks its signature and counter, and returns the enrolled module id.
  // Not tried on a real tag yet.
  bool readTag(char* out, int len) override {
    if (!nfc.inListPassiveTarget()) return false;
    uint8_t selApp[] = {0x00, 0xA4, 0x04, 0x00, 0x07, 0xD2, 0x76, 0x00, 0x00, 0x85, 0x01, 0x01, 0x00};
    uint8_t selFile[] = {0x00, 0xA4, 0x00, 0x0C, 0x02, 0xE1, 0x04};
    uint8_t res[64]; char text[180] = {}; size_t n = 0;
    uint8_t rl = sizeof res; if (!nfc.inDataExchange(selApp, sizeof selApp, res, &rl) || rl < 2 || res[rl - 2] != 0x90) return false;
    rl = sizeof res; if (!nfc.inDataExchange(selFile, sizeof selFile, res, &rl) || rl < 2 || res[rl - 2] != 0x90) return false;
    for (uint8_t off = 0; off < 160; off += 40) {
      uint8_t rd[] = {0x00, 0xB0, 0x00, off, 40};
      rl = sizeof res;
      if (!nfc.inDataExchange(rd, sizeof rd, res, &rl) || rl < 2 || res[rl - 2] != 0x90) break;
      for (int i = 0; i < rl - 2 && n < sizeof text - 1; i++) text[n++] = res[i] ? (char)res[i] : ' ';
    }
    SunTag t;
    if (!parseSun(text, &t)) return false;
    for (const Enrolled& e : ENROLLED) {
      if (memcmp(e.uid, t.uid, 7)) continue;
      uint32_t last = prefs.getUInt(e.module, 0);
      if (!verifySun(t, e.tagKey, last)) return false;                    // wrong key, or a copy of an earlier tap
      if (prefs.putUInt(e.module, t.counter) == 0) return false;          // could not remember the tap: refuse
      snprintf(out, len, "%s", e.module);
      return true;
    }
    return false;  // a tag this dock has not been told about
  }
  int weighG() override { delay(500); return scale.wait_ready_timeout(1000) ? (int)lround(scale.get_units(5)) : -1000; }
  // TODO: Bluetooth LE write to the cartridge and wait for its "armed" reply. Until that exists the dock must not say it
  // happened, so every swap stops at the token step. AEGIS_BENCH_NO_CARTRIDGE skips this on a bench with no cartridge.
  bool sendApproval(const char*, const char*) override {
#ifdef AEGIS_BENCH_NO_CARTRIDGE
    return true;
#else
    return false;
#endif
  }
  void finger(bool pushed) override { release.write(fingerAngle(AEGIS_FINGER_REST, AEGIS_FINGER_DIR, pushed ? kFingerStroke : 0)); delay(500); }
  float rail5() override { return analogReadMilliVolts(V5_PIN) * (13.3f / 3.3f) / 1000.0f; }
  float rail12() override { return analogReadMilliVolts(V12_PIN) * (39.8f / 6.8f) / 1000.0f; }
  int elapsedS() override { return (millis() - swapT0) / 1000; }
  bool linkUp() override { return linkOk; }
  bool anyMoving() override { return false; }  // moves are blocking in this build, so nothing overlaps
} hw;

Dock* dock;

static Clock nowClock() {
  time_t t = time(nullptr);
  return Clock{t > 1700000000, (int64_t)t, bootEpoch};
}

static void sendJson(JsonDocument& doc) {
  doc["v"] = 1; doc["dock"] = AEGIS_DOCK_ID; doc["seq"] = ++seq;
  String s; serializeJson(doc, s); ws.sendTXT(s);
}

// Only while a swap runs: the bench keys move things too, and those are not a swap.
static void say(const char* step) {
  if (!busy || !linkOk) return;
  JsonDocument d; d["type"] = "status"; d["state"] = "swapping"; d["step"] = step;
  sendJson(d);
}

static void fault(Code c, const char* detail) {
  JsonDocument d; d["type"] = "fault"; d["code"] = codeName(c); d["detail"] = detail; d["recoverable"] = true;
  sendJson(d);
}

static void onMessage(const char* text) {
  JsonDocument in;
  if (deserializeJson(in, text)) return;
  if (in["v"] != 1) { fault(Code::none, "unknown protocol version"); return; }
  const char* type = in["type"] | "";
  if (!strcmp(type, "policy")) {
    dock->policy.expiry = !strcmp(in["rules"]["expiry"] | "block", "warn") ? Rule::warn : Rule::block;
    dock->policy.charge = !strcmp(in["rules"]["charge"] | "block", "warn") ? Rule::warn : Rule::block;
    int lo = in["warnCharge"] | 20, min = in["minCharge"] | 50;
    if (min >= 1 && min <= 100 && lo >= 0 && lo <= min) { dock->policy.minCharge = min; dock->policy.warnCharge = lo; }
  } else if (!strcmp(type, "approval")) {
    if (!keyOk) { fault(Code::token_forged, "AEGIS_HMAC_KEY is not 64 hex characters: no approval can be accepted"); return; }
    static char today[11], msg[512], sig[65];
    snprintf(msg, sizeof msg, "%s", (const char*)(in["msg"] | "")); snprintf(sig, sizeof sig, "%s", (const char*)(in["sig"] | ""));
    // Read the signed message first. The envelope is not signed, so nothing in it may choose the drone, the type or the mass limit.
    Approval a = {};
    Code bad = openApproval(msg, sig, key, keyLen, &a);
    if (bad != Code::none) { fault(bad, "approval refused before any movement"); return; }
    const DroneCfg* d = nullptr;
    for (const DroneCfg& x : DRONES) if (!strcmp(x.id, a.drone)) d = &x;
    if (!d) { fault(Code::token_wrong, "approval is for a drone this dock does not know"); return; }
    char mtype[4] = {}; strncpy(mtype, a.module, 3);
    Clock c = nowClock(); time_t t = (time_t)c.now; strftime(today, sizeof today, "%Y-%m-%d", gmtime(&t));
    SwapRequest req{mtype, a.incident, Drone{d->id, d->limitG}, today, msg, sig, a.module};
    swapT0 = millis();
    busy = true;
    SwapResult r = dock->run(req, c);
    busy = false;
    JsonDocument out; out["type"] = "release_result"; out["incident"] = req.incident; out["ok"] = r.ok;
    out["blockedAt"] = r.ok ? nullptr : stepName(r.blockedAt);
    JsonArray reasons = out["reasons"].to<JsonArray>(); if (!r.ok) reasons.add(codeName(r.reason));
    out["sub"] = r.approval.sub;
    JsonArray steps = out["steps"].to<JsonArray>();
    for (int i = 0; i < r.nSteps; i++) { JsonObject s = steps.add<JsonObject>(); s["name"] = stepName(r.steps[i]); s["wire"] = stepWire(r.steps[i]); }
    sendJson(out);
  } else {
    fault(Code::none, "unknown message type");
  }
}

static void onWs(WStype_t type, uint8_t* payload, size_t len) {
  if (type == WStype_CONNECTED) linkOk = true;
  else if (type == WStype_DISCONNECTED) linkOk = false;  // a lost link never opens the latch
  else if (type == WStype_TEXT) { if (busy || inbox.length()) fault(Code::overlap, "a swap is running"); else inbox = String((const char*)payload, len); }
}

static size_t hexToBytes(const char* hex, uint8_t* out, size_t max) {
  size_t n = 0;
  for (; hex[0] && hex[1] && n < max; hex += 2) { char b[3] = {hex[0], hex[1], 0}; out[n++] = (uint8_t)strtoul(b, nullptr, 16); }
  return n;
}

void setup() {
  Serial.begin(115200);
  for (int p : {LIFT_STEP, LIFT_DIR, CAR_STEP, CAR_DIR, DRV_EN}) pinMode(p, OUTPUT);
  digitalWrite(DRV_EN, HIGH);
  pinMode(STOP_BOTTOM, INPUT_PULLUP); pinMode(STOP_TOP, INPUT_PULLUP);
  release.attach(RELEASE); release.write(AEGIS_FINGER_REST);  // clear of the slide, so the mount's spring keeps the latch closed
  prefs.begin("aegis");
  Wire.begin(SDA_PIN, SCL_PIN); nfc.begin(); nfc.SAMConfig();
  scale.begin(HX_DT, HX_SCK); scale.set_scale(prefs.getFloat("hxScale", 420.0f));  // zeroed each time the lift is at rest
  keyLen = hexToBytes(AEGIS_HMAC_KEY, key, sizeof key);
  keyOk = strlen(AEGIS_HMAC_KEY) == 64 && strspn(AEGIS_HMAC_KEY, "0123456789abcdefABCDEF") == 64;
  if (!keyOk) keyLen = 0;  // openApproval refuses everything without a real key
  dock = new Dock(hw, key, keyLen);
  dock->readMm = AEGIS_TAG_MM;
  int slot = 0;
  for (const Enrolled& e : ENROLLED) if (slot < kSlots) {
    static char types[kSlots][4]; strncpy(types[slot], e.module, 3);
    // Seat and charge come from the cartridge over Bluetooth LE. Until that link exists they are unknown, so the gate refuses.
#ifdef AEGIS_BENCH_NO_CARTRIDGE
    Passport p{e.module, e.grams, e.expires, 100, true, e.lite};
#else
    Passport p{e.module, e.grams, e.expires, 0, false, e.lite};
#endif
    dock->slots[slot] = Slot{true, p, types[slot]}; slot++;
  }
  // Never dial out with the placeholders from config.example.h: no certificate to check the relay against, or a code anyone could guess.
  linkAllowed = strncmp(AEGIS_RELAY_CA, "-----BEGIN CERTIFICATE-----", 27) == 0 && strlen(AEGIS_DOCK_CODE) >= 16 && strncmp(AEGIS_DOCK_CODE, "replace-with", 12) != 0;
  if (!linkAllowed) Serial.println("config.h: AEGIS_RELAY_CA must be a PEM certificate and AEGIS_DOCK_CODE a real code of 16+ characters. The dock stays offline.");
  WiFi.begin(AEGIS_WIFI_SSID, AEGIS_WIFI_PASS);
  configTime(0, 0, "pool.ntp.org");
  ws.beginSslWithCA(AEGIS_RELAY_HOST, AEGIS_RELAY_PORT, AEGIS_RELAY_PATH, AEGIS_RELAY_CA);  // checks the relay's certificate
  ws.setExtraHeaders("Authorization: Bearer " AEGIS_DOCK_CODE);  // after begin, which resets the headers
  ws.onEvent(onWs);
  ws.setReconnectInterval(5000);
}

void loop() {
  if (linkAllowed) ws.loop();
  if (inbox.length()) { String m = inbox; inbox = ""; onMessage(m.c_str()); }
#ifdef AEGIS_BENCH_NO_CARTRIDGE
  // Bench only. u: take the module off the parked drone, with an empty cup under it. + and -: move the finger one degree.
  // 0: finger to rest. h: lift to the bottom. m: lift halfway and hold, for the power-cut test.
  static int stroke = 0;
  int key1 = Serial.read();
  if (key1 == '+' || key1 == '-' || key1 == '0') {
    stroke = key1 == '0' ? 0 : constrain(stroke + (key1 == '+' ? 1 : -1), 0, kFingerStroke);
    release.write(fingerAngle(AEGIS_FINGER_REST, AEGIS_FINGER_DIR, stroke));
    Serial.printf("finger %d of %d degrees\n", stroke, kFingerStroke);
  } else if (key1 == 'u' || key1 == 'h' || key1 == 'm') {
    stroke = 0; busy = true;
    Code c = Code::none;
    if (key1 == 'u') c = dock->unload();
    else if (!hw.liftTo(0) || (key1 == 'm' && !hw.liftTo(kLiftFullMm / 2))) c = Code::jam;
    busy = false;
    Serial.println(c == Code::none ? "done" : codeName(c));
  }
#endif
  static bool clockSet = false;
  Clock c = nowClock();
  if (c.synced && !clockSet) { clockSet = true; bootEpoch = c.now; }  // approvals issued before this are refused
  static uint32_t last = 0;
  if (linkOk && millis() - last > 5000) {
    last = millis();
    JsonDocument d; d["type"] = "status"; d["state"] = "idle"; d["fw"] = "0.1.0";
    d["clock"]["synced"] = c.synced; d["clock"]["epoch"] = c.now;
    sendJson(d);
  }
}
