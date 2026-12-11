// NTAG 424 DNA Secure Unique NFC (SUN) check, NXP AN12196: the tag adds its UID, a read counter and a truncated AES-CMAC to
// its text on every tap. A copied tag shows an old counter or a bad CMAC, so a plain clone is refused.
#pragma once
#include <stddef.h>
#include <stdint.h>

namespace aegis {
void aes128(const uint8_t key[16], const uint8_t in[16], uint8_t out[16]);
void aesCmac(const uint8_t key[16], const uint8_t* msg, size_t len, uint8_t out[16]);

struct SunTag { uint8_t uid[7]; uint32_t counter; uint8_t mac[8]; };
// Reads "u=<14 hex>&c=<6 hex>&s=<16 hex>" from the tag's text. False if any field is missing or not hex.
bool parseSun(const char* text, SunTag* out);
// True only if the CMAC is right and the counter is above the last one seen for this tag.
bool verifySun(const SunTag& t, const uint8_t fileKey[16], uint32_t lastCounter);
}
