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

// ---- pins (wiring.js w4, w7 to w11) ----
constexpr int LIFT_STEP = 25, LIFT_DIR = 26, CAR_STEP = 27, CAR_DIR = 14, DRV_EN = 13;
constexpr int SDA_PIN = 21, SCL_PIN = 22, HX_DT = 34, HX_SCK = 32;
constexpr int STOP_BOTTOM = 33, STOP_TOP = 19, ARM_L = 16, ARM_R = 17, RELEASE = 18;
constexpr int STEPS_PER_DEG = 200 * 16 / 360 * 3;  // 1.8° motor, 1/16 microstep, 3:1 belt: tune on the bench
// Rail monitors: a 10k/3k3 divider for 5 V and a 33k/6k8 divider for 12 V. PROPOSED pins, not in wiring.js yet. Unwired they read
// near 0 V, so the dock refuses with `brownout` instead of assuming the rails are fine.
constexpr int V5_PIN = 36, V12_PIN = 39;
constexpr uint32_t MOVE_TIMEOUT_MS = 15000;

Servo armL, armR, release;
HX711 scale;
Adafruit_PN532 nfc(-1, -1);  // I2C, no IRQ/reset pins
WebSocketsClient ws;
Preferences prefs;
static uint8_t key[64];
static size_t keyLen = 0;
static uint32_t seq = 0;
static int carouselDeg = 0;
static bool linkOk = false;
static int64_t bootEpoch = 0;
static bool keyOk = false;
static uint32_t swapT0 = 0;

static bool stepUntil(int stepPin, int dirPin, bool up, long steps, int stopPin) {
  digitalWrite(dirPin, up); digitalWrite(DRV_EN, LOW);
  uint32_t t0 = millis();
  for (long i = 0; steps < 0 || i < steps; i++) {
    if (stopPin >= 0 && digitalRead(stopPin) == LOW) break;
    if (millis() - t0 > MOVE_TIMEOUT_MS) { digitalWrite(DRV_EN, HIGH); return false; }
    digitalWrite(stepPin, HIGH); delayMicroseconds(400); digitalWrite(stepPin, LOW); delayMicroseconds(400);
  }
  digitalWrite(DRV_EN, HIGH);
  return stopPin < 0 || digitalRead(stopPin) == LOW;
}

struct EspHw : Hw {
  bool carouselTo(int deg) override {
    long d = (long)(deg - carouselDeg) * STEPS_PER_DEG;
    bool ok = stepUntil(CAR_STEP, CAR_DIR, d >= 0, labs(d), -1);
    if (ok) carouselDeg = deg;
    return ok;
  }
  bool liftUp() override { return stepUntil(LIFT_STEP, LIFT_DIR, true, -1, STOP_TOP); }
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
  int weighG() override { return scale.is_ready() ? (int)lround(scale.get_units(5)) : -1000; }
  // TODO: Bluetooth LE write to the cartridge and wait for its "armed" reply. Until that exists the dock must not say it
  // happened, so every swap stops at the token step. AEGIS_BENCH_NO_CARTRIDGE skips this on a bench with no cartridge.
  bool sendApproval(const char*, const char*) override {
#ifdef AEGIS_BENCH_NO_CARTRIDGE
    return true;
#else
    return false;
#endif
  }
  bool armsCentre() override { armL.write(90); armR.write(90); delay(1500); return true; }
  bool latchOpen() override { release.write(150); delay(800); release.write(30); return true; }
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
    SwapResult r = dock->run(req, c);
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
  else if (type == WStype_TEXT) { payload[len] = 0; onMessage((const char*)payload); }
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
  armL.attach(ARM_L); armR.attach(ARM_R); release.attach(RELEASE); release.write(30);  // latch closed at boot
  prefs.begin("aegis");
  Wire.begin(SDA_PIN, SCL_PIN); nfc.begin(); nfc.SAMConfig();
  scale.begin(HX_DT, HX_SCK); scale.set_scale(prefs.getFloat("hxScale", 420.0f)); scale.tare();  // the dock must boot with an empty carriage
  keyLen = hexToBytes(AEGIS_HMAC_KEY, key, sizeof key);
  keyOk = strlen(AEGIS_HMAC_KEY) == 64 && strspn(AEGIS_HMAC_KEY, "0123456789abcdefABCDEF") == 64;
  if (!keyOk) keyLen = 0;  // openApproval refuses everything without a real key
  dock = new Dock(hw, key, keyLen);
  int slot = 0;
  for (const Enrolled& e : ENROLLED) if (slot < kSlots) {
    static char types[kSlots][4]; strncpy(types[slot], e.module, 3);
    // Seat and charge come from the cartridge over Bluetooth LE. Until that link exists they are unknown, so the gate refuses.
#ifdef AEGIS_BENCH_NO_CARTRIDGE
    Passport p{e.module, e.grams, e.expires, 100, true};
#else
    Passport p{e.module, e.grams, e.expires, 0, false};
#endif
    dock->slots[slot] = Slot{true, p, types[slot]}; slot++;
  }
  WiFi.begin(AEGIS_WIFI_SSID, AEGIS_WIFI_PASS);
  configTime(0, 0, "pool.ntp.org");
  ws.beginSslWithCA(AEGIS_RELAY_HOST, AEGIS_RELAY_PORT, AEGIS_RELAY_PATH, AEGIS_RELAY_CA);  // checks the relay's certificate
  ws.onEvent(onWs);
  ws.setReconnectInterval(5000);
}

void loop() {
  ws.loop();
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
