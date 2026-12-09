#include "ntag424.h"
#include <string.h>

namespace aegis {
namespace {
uint8_t xt(uint8_t x) { return (uint8_t)((x << 1) ^ ((x >> 7) * 0x1b)); }
// The AES S-box, computed once from its definition (inverse in GF(2^8), then the affine step).
const uint8_t* sbox() {
  static uint8_t s[256]; static bool done = false;
  if (done) return s;
  uint8_t p = 1, q = 1;
  do {
    p = p ^ xt(p);
    q ^= q << 1; q ^= q << 2; q ^= q << 4; if (q & 0x80) q ^= 0x09;
    uint8_t r = q ^ (uint8_t)(q << 1 | q >> 7) ^ (uint8_t)(q << 2 | q >> 6) ^ (uint8_t)(q << 3 | q >> 5) ^ (uint8_t)(q << 4 | q >> 4);
    s[p] = r ^ 0x63;
  } while (p != 1);
  s[0] = 0x63; done = true;
  return s;
}
void dbl(uint8_t b[16]) {
  uint8_t carry = b[0] >> 7;
  for (int i = 0; i < 15; i++) b[i] = (uint8_t)(b[i] << 1 | b[i + 1] >> 7);
  b[15] = (uint8_t)(b[15] << 1) ^ (carry ? 0x87 : 0);
}
int nib(char c) { return c >= '0' && c <= '9' ? c - '0' : c >= 'a' && c <= 'f' ? c - 'a' + 10 : c >= 'A' && c <= 'F' ? c - 'A' + 10 : -1; }
bool hexField(const char* text, const char* name, uint8_t* out, int n) {
  const char* p = strstr(text, name);
  if (!p) return false;
  p += strlen(name);
  for (int i = 0; i < n; i++) {
    int h = nib(p[2 * i]); if (h < 0) return false;
    int l = nib(p[2 * i + 1]); if (l < 0) return false;
    out[i] = (uint8_t)(h << 4 | l);
  }
  return nib(p[2 * n]) < 0;  // longer than expected is wrong too
}
}  // namespace

void aes128(const uint8_t key[16], const uint8_t in[16], uint8_t out[16]) {
  const uint8_t* S = sbox();
  uint8_t k[16], s[16], rc = 1;
  memcpy(k, key, 16);
  for (int i = 0; i < 16; i++) s[i] = in[i] ^ k[i];
  for (int r = 1; r <= 10; r++) {
    uint8_t t[16];
    for (int c = 0; c < 4; c++) for (int w = 0; w < 4; w++) t[4 * c + w] = S[s[4 * ((c + w) % 4) + w]];
    if (r < 10) for (int c = 0; c < 4; c++) {
      uint8_t* a = t + 4 * c; uint8_t a0 = a[0], all = a[0] ^ a[1] ^ a[2] ^ a[3];
      a[0] ^= all ^ xt(a[0] ^ a[1]); a[1] ^= all ^ xt(a[1] ^ a[2]); a[2] ^= all ^ xt(a[2] ^ a[3]); a[3] ^= all ^ xt(a[3] ^ a0);
    }
    k[0] ^= S[k[13]] ^ rc; k[1] ^= S[k[14]]; k[2] ^= S[k[15]]; k[3] ^= S[k[12]]; rc = xt(rc);
    for (int i = 4; i < 16; i++) k[i] ^= k[i - 4];
    for (int i = 0; i < 16; i++) s[i] = t[i] ^ k[i];
  }
  memcpy(out, s, 16);
}

void aesCmac(const uint8_t key[16], const uint8_t* msg, size_t len, uint8_t out[16]) {
  uint8_t sub[16] = {0}, x[16] = {0}, b[16];
  aes128(key, sub, sub); dbl(sub);
  size_t blocks = len ? (len + 15) / 16 : 1;
  for (size_t i = 0; i + 1 < blocks; i++) { for (int j = 0; j < 16; j++) x[j] ^= msg[16 * i + j]; aes128(key, x, x); }
  size_t at = 16 * (blocks - 1), rest = len - at;
  memset(b, 0, 16); if (rest) memcpy(b, msg + at, rest);
  if (rest < 16) { b[rest] = 0x80; dbl(sub); }
  for (int j = 0; j < 16; j++) x[j] ^= b[j] ^ sub[j];
  aes128(key, x, out);
}

bool parseSun(const char* text, SunTag* out) {
  uint8_t c[3];
  if (!text || !hexField(text, "u=", out->uid, 7) || !hexField(text, "c=", c, 3) || !hexField(text, "s=", out->mac, 8)) return false;
  out->counter = (uint32_t)c[0] << 16 | (uint32_t)c[1] << 8 | c[2];
  return true;
}

bool verifySun(const SunTag& t, const uint8_t fileKey[16], uint32_t lastCounter) {
  uint8_t sv[16] = {0x3c, 0xc3, 0x00, 0x01, 0x00, 0x80}, session[16], full[16];
  memcpy(sv + 6, t.uid, 7);
  sv[13] = (uint8_t)t.counter; sv[14] = (uint8_t)(t.counter >> 8); sv[15] = (uint8_t)(t.counter >> 16);
  aesCmac(fileKey, sv, 16, session);
  aesCmac(session, nullptr, 0, full);
  uint8_t diff = 0;
  for (int i = 0; i < 8; i++) diff |= full[2 * i + 1] ^ t.mac[i];  // the tag sends every second byte
  return diff == 0 && t.counter > lastCounter;
}
}  // namespace aegis
