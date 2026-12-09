// Portable SHA-256 and HMAC-SHA256 (FIPS 180-4, RFC 2104). Same code on the ESP32 and on the PC,
// so the native tests check exactly what the dock runs.
#pragma once
#include <stddef.h>
#include <stdint.h>

namespace aegis {
void sha256(const uint8_t* data, size_t len, uint8_t out[32]);
void hmacSha256(const uint8_t* key, size_t keyLen, const uint8_t* msg, size_t msgLen, uint8_t out[32]);
// 64 lowercase hex characters plus a terminating zero.
void toHex(const uint8_t in[32], char out[65]);
// Compares in time that does not depend on where the strings differ.
bool equalConstTime(const char* a, const char* b, size_t len);
}
