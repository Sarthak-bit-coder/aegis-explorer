// Copy to include/config.h and fill in. config.h is in .gitignore: the key never goes in git.
#pragma once
#include <stdint.h>
#define AEGIS_WIFI_SSID   "your-network"
#define AEGIS_WIFI_PASS   "your-password"
#define AEGIS_RELAY_HOST  "relay.example.org"   // the relay the dock dials out to (PROTOCOL.md)
#define AEGIS_RELAY_PORT  443
#define AEGIS_RELAY_PATH  "/dock"
#define AEGIS_DOCK_ID     "dock-01"
// This dock's own code, 16 characters or more. Start the relay with AEGIS_DOCKS="dock-01:<the same code>".
#define AEGIS_DOCK_CODE   "replace-with-a-long-code"
// 32+ random bytes, the same value the relay signs with. Make one with:
//   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
#define AEGIS_HMAC_KEY    "replace-with-64-hex-characters"
// Root certificate that signed the relay's certificate (PEM). The dock refuses a relay it cannot verify.
#define AEGIS_RELAY_CA    "-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----\n"

// Drones this dock serves. The mass limit lives here, never in a message. Both figures are published, unverified by us.
struct DroneCfg { const char* id; int limitG; };
static const DroneCfg DRONES[] = {{"X10-1", 271}, {"M4TD-1", 122}};

// Cartridges this dock knows, one per slot: tag UID, that tag's own AES key, and the passport. Replace with your own.
// lite: true for a Lite module (tag only, no battery, board or latch). The dock then checks tag, weight, date and approval, and arms nothing.
struct Enrolled { const char* module; uint8_t uid[7]; uint8_t tagKey[16]; int grams; const char* expires; bool lite; };
static const Enrolled ENROLLED[] = {
  {"NAL-02", {0x04, 0, 0, 0, 0, 0, 0}, {0}, 140, "2027-09", false},
};

// 1: a person turns the carousel and presses Enter in the serial monitor. 0: the stepper turns it, one to one.
#define AEGIS_CAROUSEL_BY_HAND 1

// Lift height in mm where the tag reader is tried, 72 to 92. Use the middle of the range that reads on your dock.
#define AEGIS_TAG_MM 82
// Lift per turn of the screw in mm. Change to 2 if you fit the finer screw.
#define AEGIS_LEAD_MM 8
// Release finger: the servo angle where it stands straight up, and which way pushes the slide (1 or -1). The horn fits only every
// 17 degrees or so, so 90 can be off by up to 9. Find both with no drone mount on the deck: turn on the bench build below, open the
// serial monitor, and press + to move one degree at a time.
#define AEGIS_FINGER_REST 90
#define AEGIS_FINGER_DIR 1

// Bench only: run the mechanism with no cartridge electronics. Skips the cartridge's own check, seat and charge. Never define it in use.
// #define AEGIS_BENCH_NO_CARTRIDGE
