// Copy to include/config.h and fill in. config.h is in .gitignore: the key never goes in git.
#pragma once
#include <stdint.h>
#define AEGIS_WIFI_SSID   "your-network"
#define AEGIS_WIFI_PASS   "your-password"
#define AEGIS_RELAY_HOST  "relay.example.org"   // the relay the dock dials out to (PROTOCOL.md)
#define AEGIS_RELAY_PORT  443
#define AEGIS_RELAY_PATH  "/dock"
#define AEGIS_DOCK_ID     "dock-01"
// 32+ random bytes, the same value the relay signs with. Make one with:
//   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
#define AEGIS_HMAC_KEY    "replace-with-64-hex-characters"
// Root certificate that signed the relay's certificate (PEM). The dock refuses a relay it cannot verify.
#define AEGIS_RELAY_CA    "-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----\n"

// Drones this dock serves. The mass limit lives here, never in a message. Both figures are published, unverified by us.
struct DroneCfg { const char* id; int limitG; };
static const DroneCfg DRONES[] = {{"X10-1", 315}, {"M4TD-1", 174}};

// Cartridges this dock knows, one per slot: tag UID, that tag's own AES key, and the passport. Replace with your own.
struct Enrolled { const char* module; uint8_t uid[7]; uint8_t tagKey[16]; int grams; const char* expires; };
static const Enrolled ENROLLED[] = {
  {"NAL-02", {0x04, 0, 0, 0, 0, 0, 0}, {0}, 140, "2027-09"},
};

// 1: a person turns the carousel and presses Enter in the serial monitor. 0: the stepper turns it, one to one.
#define AEGIS_CAROUSEL_BY_HAND 1

// Bench only: run the mechanism with no cartridge electronics. Skips the cartridge's own check, seat and charge. Never define it in use.
// #define AEGIS_BENCH_NO_CARTRIDGE
