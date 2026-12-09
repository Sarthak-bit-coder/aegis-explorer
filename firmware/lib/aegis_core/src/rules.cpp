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
  if (p.charge < pol.warnCharge) apply(Code::charge, Rule::block);
  else if (p.charge < pol.minCharge) apply(Code::charge, pol.charge);
  if (!p.seated) apply(Code::seat, Rule::block);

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
int NonceStore::size(int64_t now) const {
  int k = 0;
  for (int i = 0; i < kNonceSlots; i++) if (n_[i][0] && now - t_[i] <= kMaxValiditySec + kSkewSec) k++;
  return k;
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

ApprovalResult verifyApproval(const char* msg, const char* sigHex, const uint8_t* key, size_t keyLen,
                              const Expect& e, const Clock& clk, NonceStore& used) {
  ApprovalResult r;
  if (!clk.synced) { r.code = Code::clock_unknown; return r; }

  uint8_t mac[32]; char hex[65];
  hmacSha256(key, keyLen, (const uint8_t*)msg, strlen(msg), mac);
  toHex(mac, hex);
  if (!sigHex || strlen(sigHex) != 64 || !equalConstTime(hex, sigHex, 64)) { r.code = Code::token_forged; return r; }

  char module[24], drone[24], incident[24], nonce[24];
  int64_t v = 0, iat = 0, exp = 0;
  if (!jsonInt(msg, "v", &v) || v != 1 || !jsonStr(msg, "module", module, sizeof module) ||
      !jsonStr(msg, "drone", drone, sizeof drone) || !jsonStr(msg, "incident", incident, sizeof incident) ||
      !jsonStr(msg, "nonce", nonce, sizeof nonce) || !jsonInt(msg, "iat", &iat) || !jsonInt(msg, "exp", &exp) ||
      strlen(nonce) != 16) { r.code = Code::token_wrong; return r; }
  jsonStr(msg, "sub", r.sub, sizeof r.sub);

  if (strcmp(module, e.module) || strcmp(drone, e.drone) || strcmp(incident, e.incident)) { r.code = Code::token_wrong; return r; }
  if (exp - iat > kMaxValiditySec || exp < iat) { r.code = Code::token_wrong; return r; }
  if (clk.now > exp + kSkewSec) { r.code = Code::token_expired; return r; }
  if (iat + kSkewSec < clk.bootEpoch) { r.code = Code::token_replayed; return r; }  // issued before boot: nonce list may be lost
  if (used.seen(nonce, clk.now)) { r.code = Code::token_replayed; return r; }

  used.add(nonce, clk.now);
  r.exp = exp;
  return r;
}

}  // namespace aegis
