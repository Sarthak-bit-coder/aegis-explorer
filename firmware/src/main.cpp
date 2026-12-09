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

using namespace aegis;

// ---- pins (wiring.js w4, w7 to w11) ----
constexpr int LIFT_STEP = 25, LIFT_DIR = 26, CAR_STEP = 27, CAR_DIR = 14, DRV_EN = 13;
constexpr int SDA_PIN = 21, SCL_PIN = 22, HX_DT = 34, HX_SCK = 32;
constexpr int STOP_BOTTOM = 33, STOP_TOP = 19, ARM_L = 16, ARM_R = 17, RELEASE = 18;
constexpr int STEPS_PER_DEG = 200 * 16 / 360 * 3;  // 1.8° motor, 1/16 microstep, 3:1 belt: tune on the bench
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
  bool readTag(char* out, int len) override {
    // Reads the module id from the tag's NDEF text. TODO before the bench demo: verify the NTAG 424 DNA
    // SUN message (AES-CMAC over UID and read counter) so a copied tag is refused. Until then a cloned tag passes.
    uint8_t uid[7], uidLen;
    if (!nfc.readPassiveTargetID(PN532_MIFARE_ISO14443A, uid, &uidLen, 500)) return false;
    uint8_t page[4]; char text[32] = {}; int n = 0;
    for (int p = 4; p < 12 && n < 28; p++) {
      if (!nfc.ntag2xx_ReadPage(p, page)) return false;
      for (int i = 0; i < 4; i++) text[n++] = (char)page[i];
    }
    const char* id = strstr(text, "en");  // NDEF text record: language code, then the id
    if (!id) return false;
    snprintf(out, len, "%.*s", 6, id + 2);
    return true;
  }
  int weighG() override { return scale.is_ready() ? (int)lround(scale.get_units(5)) : -1000; }
  bool sendApproval(const char*, const char*) override {
    // BLE to the cartridge's ESP32-C3 (wiring.js r2). TODO: BLE write + wait for the cartridge's "armed" reply.
    return true;
  }
  bool armsCentre() override { armL.write(90); armR.write(90); delay(1500); return true; }
  bool latchOpen() override { release.write(150); delay(800); release.write(30); return true; }
  float rail5() override { return 5.0f; }   // TODO: divider on a spare ADC pin
  float rail12() override { return 12.0f; }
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
    dock->policy.minCharge = in["minCharge"] | 50;
    dock->policy.warnCharge = in["warnCharge"] | 20;
  } else if (!strcmp(type, "approval")) {
    // The relay also sends which type and drone the swap is for (fields added in v1, ignored by older docks).
    static char today[11];
    Clock c = nowClock(); time_t t = (time_t)c.now; strftime(today, sizeof today, "%Y-%m-%d", gmtime(&t));
    SwapRequest req{in["moduleType"] | "", in["incident"] | "", Drone{in["drone"] | "X10-1", in["limitG"] | 385},
                    today, in["msg"] | "", in["sig"] | ""};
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
  Wire.begin(SDA_PIN, SCL_PIN); nfc.begin(); nfc.SAMConfig();
  scale.begin(HX_DT, HX_SCK); scale.set_scale(prefs.getFloat("hxScale", 420.0f)); scale.tare();
  keyLen = hexToBytes(AEGIS_HMAC_KEY, key, sizeof key);
  dock = new Dock(hw, key, keyLen);
  WiFi.begin(AEGIS_WIFI_SSID, AEGIS_WIFI_PASS);
  configTime(0, 0, "pool.ntp.org");
  ws.beginSSL(AEGIS_RELAY_HOST, AEGIS_RELAY_PORT, AEGIS_RELAY_PATH);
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
