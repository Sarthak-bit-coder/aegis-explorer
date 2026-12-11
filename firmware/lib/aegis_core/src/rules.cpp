#include "rules.h"
#include "sha256.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

namespace aegis {

const char* codeName(Code c) {
  static const char* names[] = {"none", "mass", "expiry", "charge", "seat", "tag", "weigh", "token_forged",
    "token_expired", "token_replayed", "token_wrong", "overlap", "jam", "brownout", "no_cartridge",
    "link_lost", "clock_unknown"};
  return names[(int)c];
}

GateResult checkPassport(const Passport& p, const Drone& d, const char* today, const Policy& pol) {
  GateResult r;
  bool warned = false, blocked = false;
  auto apply = [&](Code c, Rule rule) { r.add(c); if (rule == Rule::block) blocked = true; else warned = true; };

  if (p.grams >= d.limitG) apply(Code::mass, Rule::block);  // logic.js: ok when grams < limit
  // A passport is valid through the end of its month: compare "YYYY-MM" with today's first 7 characters.
  if (strncmp(p.expires, today, 7) < 0) apply(Code::expiry, pol.expiry);
  if (!p.lite) {  // a Lite module has no battery and no seat switch: its tag and weight are still checked on the lift
    if (p.charge < pol.warnCharge) apply(Code::charge, Rule::block);
    else if (p.charge < pol.minCharge) apply(Code::charge, pol.charge);
    if (!p.seated) apply(Code::seat, Rule::block);
  }

  r.verdict = blocked ? Verdict::blocked : warned ? Verdict::warn : Verdict::go;
  return r;
}

bool NonceStore::seen(const char* nonce, int64_t now) const {
  for (int i = 0; i < kNonceSlots; i++)
    if (n_[i][0] && now - t_[i] <= kMaxValiditySec + kSkewSec && strcmp(n_[i], nonce) == 0) return true;
  return false;
}
void NonceStore::add(const char* nonce, int64_t now) {
  // Reuse the oldest slot. 64 slots inside a 630 s window is far more than one dock can approve.
  strncpy(n_[next_], nonce, 16); n_[next_][16] = 0; t_[next_] = now;
  next_ = (next_ + 1) % kNonceSlots;
}

// Finds "key": in a flat object and returns a pointer just past the colon and spaces.
static const char* findValue(const char* json, const char* key) {
  char pat[40];
  int n = snprintf(pat, sizeof pat, "\"%s\"", key);
  if (n <= 0 || n >= (int)sizeof pat) return nullptr;
  for (const char* p = strstr(json, pat); p; p = strstr(p + 1, pat)) {
    const char* q = p + n;
    while (*q == ' ') q++;
    if (*q == ':') { q++; while (*q == ' ') q++; return q; }
  }
  return nullptr;
}

bool jsonStr(const char* json, const char* key, char* out, size_t outLen) {
  const char* v = findValue(json, key);
  if (!v || *v != '"') return false;
  v++;
  size_t i = 0;
  while (*v && *v != '"') {
    if (*v == '\\') return false;  // approval fields never need escapes; refuse rather than guess
    if (i + 1 >= outLen) return false;
    out[i++] = *v++;
  }
  if (*v != '"') return false;
  out[i] = 0;
  return true;
}

bool jsonInt(const char* json, const char* key, int64_t* out) {
  const char* v = findValue(json, key);
  if (!v || !((*v >= '0' && *v <= '9') || *v == '-')) return false;
  char* end;
  long long x = strtoll(v, &end, 10);
  if (end == v) return false;
  *out = x;
  return true;
}

static bool isHex16(const char* s) {
  if (strlen(s) != 16) return false;
  for (; *s; s++) if (!((*s >= '0' && *s <= '9') || (*s >= 'a' && *s <= 'f'))) return false;
  return true;
}

Code openApproval(const char* msg, const char* sigHex, const uint8_t* key, size_t keyLen, Approval* a) {
  if (!msg || !sigHex || !key || keyLen < 16 || strlen(sigHex) != 64) return Code::token_forged;  // no usable key: accept nothing
  uint8_t mac[32]; char hex[65];
  hmacSha256(key, keyLen, (const uint8_t*)msg, strlen(msg), mac);
  toHex(mac, hex);
  if (!equalConstTime(hex, sigHex, 64)) return Code::token_forged;
  int64_t v = 0;
  if (!jsonInt(msg, "v", &v) || v != 1 || !jsonStr(msg, "sub", a->sub, sizeof a->sub) ||
      !jsonStr(msg, "module", a->module, sizeof a->module) || !jsonStr(msg, "drone", a->drone, sizeof a->drone) ||
      !jsonStr(msg, "incident", a->incident, sizeof a->incident) || !jsonStr(msg, "nonce", a->nonce, sizeof a->nonce) ||
      !jsonInt(msg, "iat", &a->iat) || !jsonInt(msg, "exp", &a->exp) || !jsonInt(msg, "win", &a->win)) return Code::token_wrong;
  if (!isHex16(a->nonce) || a->win < 1 || a->win > kMaxWindowSec) return Code::token_wrong;
  if (a->exp <= a->iat || a->exp - a->iat > kMaxValiditySec) return Code::token_wrong;
  return Code::none;
}

ApprovalResult verifyApproval(const char* msg, const char* sigHex, const uint8_t* key, size_t keyLen,
                              const Expect& e, const Clock& clk, NonceStore& used) {
  ApprovalResult r;
  if (!clk.synced) { r.code = Code::clock_unknown; return r; }
  Approval a = {};
  r.code = openApproval(msg, sigHex, key, keyLen, &a);
  if (!r.ok()) return r;
  memcpy(r.sub, a.sub, sizeof r.sub);
  if (strcmp(a.module, e.module) || strcmp(a.drone, e.drone) || strcmp(a.incident, e.incident) ||
      a.iat > clk.now + kSkewSec) r.code = Code::token_wrong;             // dated in the future counts as wrong
  else if (clk.now > a.exp + kSkewSec) r.code = Code::token_expired;
  else if (a.iat < clk.bootEpoch || used.seen(a.nonce, clk.now)) r.code = Code::token_replayed;  // before boot: the used list is gone
  if (!r.ok()) return r;
  used.add(a.nonce, clk.now);
  r.win = (int)a.win;
  return r;
}

}  // namespace aegis
