#include "swap.h"
#include <stdlib.h>
#include <string.h>

namespace aegis {

const char* stepName(Step s) {
  static const char* n[] = {"idle", "carousel", "lift", "endstop", "nfc", "weigh", "token", "arms", "release", "done", "refused"};
  return n[(int)s];
}
const char* stepWire(Step s) {
  switch (s) {
    case Step::carousel: return "w6"; case Step::lift: return "w5"; case Step::endstop: return "w9";
    case Step::nfc: return "r1"; case Step::weigh: return "w8"; case Step::token: return "r2";
    case Step::arms: return "w10"; case Step::release: return "w11"; default: return "";
  }
}

SwapResult Dock::run(const SwapRequest& req, const Clock& clk) {
  SwapResult r;
  auto refuse = [&](Step at, Code c) { r.ok = false; r.blockedAt = at; r.reason = c; return r; };
  // Before every mechanism step: nothing else moving, both rails healthy.
  auto ready = [&](Step s) -> Code {
    if (hw_.anyMoving()) return Code::overlap;
    if (hw_.rail5() < kMin5V || hw_.rail12() < kMin12V) return Code::brownout;
    (void)s; return Code::none;
  };
  auto log = [&](Step s) { if (r.nSteps < 10) r.steps[r.nSteps++] = s; };

  if (!clk.synced) return refuse(Step::idle, Code::clock_unknown);

  // Pick: first slot of the type whose passport passes (logic.js pickModule).
  int chosen = -1; bool any = false;
  for (int i = 0; i < kSlots; i++) {
    if (!slots[i].present || strcmp(slots[i].type, req.type)) continue;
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
  if ((c = ready(Step::carousel)) != Code::none) return refuse(Step::carousel, c);
  if (!hw_.carouselTo(deg)) return refuse(Step::carousel, Code::jam);
  log(Step::carousel);

  if ((c = ready(Step::lift)) != Code::none) return refuse(Step::lift, c);
  if (!hw_.liftUp()) return refuse(Step::lift, Code::jam);
  log(Step::lift);
  if (!hw_.topStop()) return refuse(Step::endstop, Code::jam);
  log(Step::endstop);

  char tag[24] = {};
  if (!hw_.readTag(tag, sizeof tag) || strcmp(tag, p.module)) return refuse(Step::nfc, Code::tag);
  log(Step::nfc);

  int g = hw_.weighG();
  if (abs(g - p.grams) > kWeighTolG) return refuse(Step::weigh, Code::weigh);
  if (g >= req.drone.limitG) return refuse(Step::weigh, Code::mass);  // the scale, not just the passport, must be under the limit
  log(Step::weigh);

  if (!hw_.linkUp()) return refuse(Step::token, Code::link_lost);
  Expect e{req.incident, p.module, req.drone.id};
  r.approval = verifyApproval(req.msg, req.sig, key_, keyLen_, e, clk, nonces);
  if (!r.approval.ok()) return refuse(Step::token, r.approval.code);
  if (!hw_.sendApproval(req.msg, req.sig)) return refuse(Step::token, Code::link_lost);
  log(Step::token);

  if ((c = ready(Step::arms)) != Code::none) return refuse(Step::arms, c);
  if (!hw_.armsCentre()) return refuse(Step::arms, Code::jam);
  log(Step::arms);

  if ((c = ready(Step::release)) != Code::none) return refuse(Step::release, c);
  if (!hw_.latchOpen()) return refuse(Step::release, Code::jam);
  log(Step::release);

  r.ok = true; r.blockedAt = Step::done;
  return r;
}

Code Cartridge::arm(const char* msg, const char* sig, const char* drone, const char* incident, const Clock& clk) {
  Expect e{incident, module_, drone};
  ApprovalResult a = verifyApproval(msg, sig, key_, keyLen_, e, clk, used_);
  if (!a.ok()) { armed_ = false; return a.code; }
  armed_ = true; until_ = a.exp;
  return Code::none;
}

bool Cartridge::mayRelease(int64_t now) {
  if (armed_ && now > until_) armed_ = false;  // window closed: disarm on its own, no dock needed
  return armed_;
}

}  // namespace aegis
