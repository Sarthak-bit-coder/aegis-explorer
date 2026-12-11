// The dock's rules, ported from src/practice/logic.js (checkModule, verifyToken) and dock.js (runDock).
// Pure code with no Arduino calls, so `pio test -e native` runs it on a PC. Reason code names match
// firmware/reason-codes.json exactly; tests/protocol.test.js checks that list.
#pragma once
#include <stddef.h>
#include <stdint.h>

namespace aegis {

enum class Code : uint8_t {
  none, mass, expiry, charge, seat, tag, weigh, token_forged, token_expired, token_replayed,
  token_wrong, overlap, jam, brownout, no_cartridge, link_lost, clock_unknown
};
const char* codeName(Code c);

enum class Rule : uint8_t { warn, block };
enum class Verdict : uint8_t { go, warn, blocked };

// Agency policy from the `policy` message. Only expiry and charge may be set to warn.
struct Policy {
  Rule expiry = Rule::block;
  Rule charge = Rule::block;
  int minCharge = 50;   // below this the charge rule applies
  int warnCharge = 20;  // below this charge always blocks, whatever the agency says
};

struct Passport {
  const char* module;   // "NAL-01"
  int grams;            // passport mass
  const char* expires;  // "YYYY-MM", valid through the end of that month
  int charge;           // percent
  bool seated;          // seat switch closed
  bool lite = false;    // no battery, board or latch: nothing to charge or arm, a person opens it. From this dock's own list, never from a message
};

struct Drone { const char* id; int limitG; };

constexpr int kMaxReasons = 6;
struct GateResult {
  Verdict verdict = Verdict::go;
  Code reasons[kMaxReasons];
  int nReasons = 0;
  void add(Code c) { if (nReasons < kMaxReasons) reasons[nReasons++] = c; }
  bool has(Code c) const { for (int i = 0; i < nReasons; i++) if (reasons[i] == c) return true; return false; }
};

// Passport gate. today is "YYYY-MM-DD". Mass and seat always block.
GateResult checkPassport(const Passport& p, const Drone& d, const char* today, const Policy& pol);

// ---- Signed one-time approvals ----
constexpr int kMaxValiditySec = 600;
constexpr int kSkewSec = 30;
constexpr int kMaxWindowSec = 300;
constexpr int kNonceSlots = 64;
// An approval can be used until exp + skew, and iat may sit a skew ahead of the dock's clock, so a nonce must be remembered for
// validity + 2 x skew after it was used. Anything shorter leaves a gap where a replay passes.
constexpr int kNonceKeepSec = kMaxValiditySec + 2 * kSkewSec;

// Remembers used one-time numbers for kNonceKeepSec. Lives in RAM: after a reboot the list is empty, which is safe because
// verifyApproval refuses every approval issued before the dock booted.
class NonceStore {
 public:
  bool seen(const char* nonce, int64_t now) const;
  void add(const char* nonce, int64_t now);
 private:
  char n_[kNonceSlots][17] = {};
  int64_t t_[kNonceSlots] = {};
  int next_ = 0;
};

struct Expect { const char* incident; const char* module; const char* drone; };
struct Clock { bool synced; int64_t now; int64_t bootEpoch; };

struct ApprovalResult {
  Code code = Code::none;   // none means accepted
  int win = 0;              // release window in seconds, enforced by the cartridge
  char sub[32] = {};        // officer identity, for the log
  bool ok() const { return code == Code::none; }
};

// Checks the signature over the exact bytes of msg before reading any field, then module/drone/incident,
// time and the one-time number. On success the nonce is recorded.
ApprovalResult verifyApproval(const char* msg, const char* sigHex, const uint8_t* key, size_t keyLen,
                              const Expect& e, const Clock& clk, NonceStore& used);

// The signature check and field parsing shared by the dock and the cartridge. Nothing is read before the signature passes.
struct Approval { char sub[32], module[24], drone[24], incident[24], nonce[24]; int64_t iat, exp, win; };
Code openApproval(const char* msg, const char* sigHex, const uint8_t* key, size_t keyLen, Approval* out);

// Reads a string or integer field from a flat JSON object (the approval msg). Returns false if absent.
bool jsonStr(const char* json, const char* key, char* out, size_t outLen);
bool jsonInt(const char* json, const char* key, int64_t* out);

}  // namespace aegis
