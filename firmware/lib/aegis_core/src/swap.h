// The 8-step swap, ported from runDock() in src/practice/dock.js:
//   carousel -> lift -> endstop -> nfc -> weigh -> token -> arms -> release
// The machine refuses at the first broken rule with a reason code and never opens the latch after a refusal.
// Hardware sits behind the Hw interface: the ESP32 build drives real pins, tests and the simulator use fakes.
#pragma once
#include "rules.h"

namespace aegis {

enum class Step : uint8_t { idle, carousel, lift, endstop, nfc, weigh, token, arms, release, done, refused };
const char* stepName(Step s);
// The src/data/wiring.js link for each step (dock.js STEP_WIRES), for the release_result log.
const char* stepWire(Step s);

constexpr int kSlots = 5;
constexpr int kSlotDeg = 360 / kSlots;               // 72
constexpr int kMaxDeg = (kSlots - 1) * kSlotDeg;     // 288: the charge-rail loop never winds past this
constexpr float kMin5V = 4.6f;
constexpr float kMin12V = 11.0f;

class Hw {
 public:
  virtual ~Hw() {}
  // Each move returns false if its end stop or position switch did not arrive before the timeout (jam).
  virtual bool carouselTo(int deg) = 0;
  virtual bool liftUp() = 0;
  virtual bool topStop() = 0;
  virtual int elapsedS() { return 0; }           // seconds since run() began, so expiry is judged at the token step, not at the start
  virtual bool readTag(char* out, int len) = 0;  // module id of the tag, only after its SUN check passed; false if none or bad
  virtual int weighG() = 0;
  virtual bool sendApproval(const char* msg, const char* sig) = 0;  // to the cartridge over BLE; true when it armed
  virtual bool armsCentre() = 0;
  virtual bool latchOpen() = 0;
  virtual float rail5() = 0;
  virtual float rail12() = 0;
  virtual bool linkUp() = 0;
  virtual bool anyMoving() = 0;  // a mechanism still running from an earlier command
};

struct Slot { bool present; Passport p; const char* type; };

struct SwapRequest {
  const char* type;      // "NAL"
  const char* incident;
  Drone drone;
  const char* today;     // "YYYY-MM-DD"
  const char* msg;       // approval, as received
  const char* sig;
  const char* module = nullptr;  // the exact cartridge the person approved; null takes the first ready one of the type
};

struct SwapResult {
  bool ok = false;
  Step blockedAt = Step::idle;
  Code reason = Code::none;
  int slot = -1;
  Step steps[10];
  int nSteps = 0;
  ApprovalResult approval;
  GateResult gate;
};

constexpr int kWeighTolG = 15;  // load cell tolerance, specs.js loadCell.tolG

class Dock {
 public:
  Dock(Hw& hw, const uint8_t* key, size_t keyLen) : hw_(hw), key_(key), keyLen_(keyLen) {}
  Slot slots[kSlots] = {};
  Policy policy;
  NonceStore nonces;
  SwapResult run(const SwapRequest& req, const Clock& clk);
 private:
  Hw& hw_;
  const uint8_t* key_;
  size_t keyLen_;
};

// The cartridge's own guard (PROTOCOL.md `win`). It checks the same signed message with its own copy of the key and times the
// window from its own uptime, because it has no clock. Nothing the dock or the link does afterwards can extend the window.
// Safe defaults: closed at power-up, closed when the window ends, closed on low battery, one release per approval.
constexpr int kLowBattMv = 3500;

class Cartridge {
 public:
  // lastIat: the value of lastIat() saved before the last power loss, or 0 for a new cartridge.
  Cartridge(const char* module, const uint8_t* key, size_t keyLen, int64_t lastIat = 0) : module_(module), key_(key), keyLen_(keyLen), lastIat_(lastIat) {}
  Code arm(const char* msg, const char* sig, uint32_t uptimeMs, int battMv);
  bool mayRelease(uint32_t uptimeMs, int battMv);  // also disarms when the window has passed or the battery is low
  void released() { armed_ = false; }              // one approval, one release
  bool armed() const { return armed_; }
  int64_t lastIat() const { return lastIat_; }     // save this to flash before telling the dock "armed"
 private:
  const char* module_;
  const uint8_t* key_;
  size_t keyLen_;
  // With no clock the cartridge cannot see that an old approval has expired. So it remembers when the newest one it took was signed
  // and refuses anything signed at that second or earlier. One number, never full, and small enough to keep through a power loss.
  int64_t lastIat_ = 0;
  bool armed_ = false;
  uint32_t t0_ = 0, winMs_ = 0;
};

}  // namespace aegis
