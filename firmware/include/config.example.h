// Copy to include/config.h and fill in. config.h is in .gitignore: the key never goes in git.
#pragma once
#define AEGIS_WIFI_SSID   "your-network"
#define AEGIS_WIFI_PASS   "your-password"
#define AEGIS_RELAY_HOST  "relay.example.org"   // the relay the dock dials out to (PROTOCOL.md)
#define AEGIS_RELAY_PORT  443
#define AEGIS_RELAY_PATH  "/dock"
#define AEGIS_DOCK_ID     "dock-01"
// 32+ random bytes, the same value the relay signs with. Make one with:
//   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
#define AEGIS_HMAC_KEY    "replace-with-64-hex-characters"
