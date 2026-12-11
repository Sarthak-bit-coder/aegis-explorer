#include "swap.h"
#include <stdlib.h>
#include <string.h>

namespace aegis {

const char* stepName(Step s) {
  static const char* n[] = {"idle", "carousel", "lift", "endstop", "nfc", "weigh", "token", "release", "done", "refused"};
  return n[(int)s];
}
const char* stepWire(Step s) {
  switch (s) {
    case Step::carousel: return "w6"; case Step::lift: return "w5"; case Step::endstop: return "w9";
    case Step::nfc: return "r1"; case Step::weigh: return "w8"; case Step::token: return "r2";
    case Step::release: return "w11"; default: return "";
  }
}

// Before every mechanism step: nothing else moving, both rails healthy.
Code Dock::ready() {
  if (hw_.anyMoving()) return Code::overlap;
  if (hw_.rail5() < kMin5V || hw_.rail12() < kMin12V) return Code::brownout;
  return Code::none;
}

// Brings a module down out of the mount. The finger lets go only once the studs are clear; if the lift sticks, it stays pushed.
void Dock::lowerOpen() {
  if (!hw_.liftTo(readMm)) return;
  hw_.finger(false);
  hw_.liftTo(0);
}

Code Dock::unload() {
  Code c = ready();
  if (c != Code::none) return c;
  if (!hw_.liftTo(0)) return Code::jam;
  hw_.finger(false);
  if (!hw_.liftTo(kLiftFullMm) || !hw_.topStop()) return Code::jam;
  hw_.finger(true);
  if (!hw_.liftTo(kLiftCheckMm)) return Code::jam;
  bool came = hw_.weighG() > kWeighTolG;
  lowerOpen();
  return came ? Code::none : Code::jam;
}

SwapResult Dock::run(const SwapRequest& req, const Clock& clk) {
  SwapResult r;
  auto refuse = [&](Step at, Code c) { r.ok = false; r.blockedAt = at; r.reason = c; return r; };
  auto log = [&](Step s) { if (r.nSteps < 10) r.steps[r.nSteps++] = s; };

  if (!clk.synced) return refuse(Step::idle, Code::clock_unknown);

  // Pick: first slot of the type whose passport passes (logic.js pickModule).
  int chosen = -1; bool any = false;
  for (int i = 0; i < kSlots; i++) {
    if (!slots[i].present || strcmp(slots[i].type, req.type)) continue;
    if (req.module && strcmp(slots[i].p.module, req.module)) continue;
    any = true;
    GateResult g = checkPassport(slots[i].p, req.drone, req.today, policy);
    r.gate = g;
    if (g.verdict != Verdict::blocked) { chosen = i; break; }
  }
  if (!any) return refuse(Step::idle, Code::no_cartridge);
  if (chosen < 0) return refuse(Step::idle, r.gate.nReasons ? r.gate.reasons[0] : Code::no_cartridge);
  r.slot = chosen;
  const Passport& p = slots[chosen].p;

  Code c;
  int deg = chosen * kSlotDeg;
  if (deg > kMaxDeg) return refuse(Step::carousel, Code::jam);
  if ((c = ready()) != Code::none) return refuse(Step::carousel, c);
  if (!hw_.liftTo(0)) return refuse(Step::carousel, Code::jam);  // the disc must never turn with the lift up through it
  hw_.finger(false);
  if (!hw_.carouselTo(deg)) return refuse(Step::carousel, Code::jam);
  log(Step::carousel);

  if ((c = ready()) != Code::none) return refuse(Step::lift, c);
  if (!hw_.liftTo(readMm)) return refuse(Step::lift, Code::jam);
  log(Step::lift);

  // A refusal from here to the token puts the module back in its cup. The drone has not been touched.
  auto putBack = [&](Step at, Code why) { hw_.liftTo(0); return refuse(at, why); };
  char tag[24] = {};
  if (!hw_.readTag(tag, sizeof tag) || strcmp(tag, p.module)) return putBack(Step::nfc, Code::tag);
  log(Step::nfc);

  int g = hw_.weighG();
  if (abs(g - p.grams) > kWeighTolG) return putBack(Step::weigh, Code::weigh);
  if (g >= req.drone.limitG) return putBack(Step::weigh, Code::mass);  // the scale, not just the passport, must be under the limit
  log(Step::weigh);

  if (!hw_.linkUp()) return putBack(Step::token, Code::link_lost);
  Expect e{req.incident, p.module, req.drone.id};
  Clock at = clk; at.now += hw_.elapsedS();
  r.approval = verifyApproval(req.msg, req.sig, key_, keyLen_, e, at, nonces);
  if (!r.approval.ok()) return putBack(Step::token, r.approval.code);
  if (!p.lite && !hw_.sendApproval(req.msg, req.sig)) return putBack(Step::token, Code::link_lost);
  log(Step::token);

  if ((c = ready()) != Code::none) return putBack(Step::endstop, c);
  hw_.finger(true);
  if (!hw_.liftTo(kLiftFullMm) || !hw_.topStop()) { lowerOpen(); return refuse(Step::endstop, Code::jam); }
  log(Step::endstop);

  hw_.finger(false);
  if (!hw_.liftTo(kLiftCheckMm)) return refuse(Step::release, Code::jam);
  g = hw_.weighG();
  if (abs(g) > kWeighTolG) {
    // Full weight: the latch missed, so the module comes down with the lift. Anything between: it may be half held, so stay under it.
    if (abs(g - p.grams) <= kWeighTolG) hw_.liftTo(0);
    return refuse(Step::release, Code::jam);
  }
  if (!hw_.liftTo(0)) return refuse(Step::release, Code::jam);
  log(Step::release);

  r.ok = true; r.blockedAt = Step::done;
  return r;
}

Code Cartridge::arm(const char* msg, const char* sig, uint32_t uptimeMs, int battMv) {
  armed_ = false;
  if (battMv < kLowBattMv) return Code::charge;
  Approval a = {};
  Code c = openApproval(msg, sig, key_, keyLen_, &a);
  if (c != Code::none) return c;
  if (strcmp(a.module, module_)) return Code::token_wrong;
  if (a.iat <= lastIat_) return Code::token_replayed;  // used already, or older than one that was
  lastIat_ = a.iat;
  armed_ = true; t0_ = uptimeMs; winMs_ = (uint32_t)a.win * 1000;
  return Code::none;
}

bool Cartridge::mayRelease(uint32_t uptimeMs, int battMv) {
  if (armed_ && (uptimeMs - t0_ >= winMs_ || battMv < kLowBattMv)) armed_ = false;  // unsigned maths survives the 49-day rollover
  return armed_;
}

}  // namespace aegis
