// The 7-step swap, in the order the CAD needs (cad/aegis/dock.py):
//   carousel -> lift -> nfc -> weigh -> token -> endstop -> release
// `lift` stops at the tag reader, below the drone, so every check runs before the module touches the mount. The finger moves only
// after a valid approval. `release` is the hand-over: finger home, lift down a little, and the scale must lose the module's weight.
// The machine refuses at the first broken rule with a reason code and never opens the latch after a refusal.
// Hardware sits behind the Hw interface: the ESP32 build drives real pins, tests and the simulator use fakes.
#pragma once
#include "rules.h"

namespace aegis {

enum class Step : uint8_t { idle, carousel, lift, endstop, nfc, weigh, token, release, done, refused };
const char* stepName(Step s);
// The src/data/wiring.js link for each step (dock.js STEP_WIRES), for the release_result log.
const char* stepWire(Step s);

constexpr int kSlots = 5;
constexpr int kSlotDeg = 360 / kSlots;               // 72
constexpr int kMaxDeg = (kSlots - 1) * kSlotDeg;     // 288: the charge-rail loop never winds past this

// Lift heights in mm above rest, from cad/aegis/dock.py. Not measured on a built dock.
constexpr int kLiftReadMm = 82;    // tag centre level with the PN532, about 10 mm away: the default for Dock::readMm
constexpr int kLiftFullMm = 209;   // studs home in the drone mount, top switch pressed
constexpr int kLiftCheckMm = 199;  // 10 mm below the top: a latched module hangs free of the platform
// 200-step motor, 1/16 microstep. leadMm is the lift per turn of the screw: 8 as drawn, 2 if the 8 mm screw creeps with the power off.
constexpr long liftSteps(int mm, int leadMm = 8) { return mm * 200L * 16 / leadMm; }
// Same motor, one to one with the disc. Multiply before dividing: 3200 / 360 is not a whole number.
constexpr long carouselSteps(int deg) { return deg * 200L * 16 / 360; }
// Release finger: 17 degrees and no more. In the CAD it presses hard on the slide at 18 and hits the latch core at 25.
constexpr int kFingerStroke = 17;
constexpr int fingerAngle(int restDeg, int dir, int strokeDeg) {
  return restDeg + (dir < 0 ? -1 : 1) * (strokeDeg < 0 ? 0 : strokeDeg > kFingerStroke ? kFingerStroke : strokeDeg);
}

constexpr float kMin5V = 4.6f;
constexpr float kMin12V = 11.0f;

class Hw {
 public:
  virtual ~Hw() {}
  // Each move returns false if its end stop or position switch did not arrive within the travel it should take (jam).
  virtual bool carouselTo(int deg) = 0;
  // Goes to a height above rest and holds there. 0 runs down to the bottom switch and zeroes the scale (the platform is empty at rest).
  virtual bool liftTo(int mm) = 0;
  virtual bool topStop() = 0;
  virtual int elapsedS() { return 0; }           // seconds since run() began, so expiry is judged at the token step, not at the start
  virtual bool readTag(char* out, int len) = 0;  // module id of the tag, only after its SUN check passed; false if none or bad
  virtual int weighG() = 0;
  virtual bool sendApproval(const char* msg, const char* sig) = 0;  // to the cartridge over BLE; true when it armed
  virtual void finger(bool pushed) = 0;  // pushed holds the drone mount's slide open, home lets its spring lock the module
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
  int readMm = kLiftReadMm;  // set on the bench, see config.example.h
  NonceStore nonces;
  SwapResult run(const SwapRequest& req, const Clock& clk);
  // Takes a module off a parked drone. The cup under the lift must be empty.
  Code unload();
 private:
  Code ready();
  void lowerOpen();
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
