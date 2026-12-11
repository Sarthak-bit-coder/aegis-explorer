# Aegis dock protocol, version 1

How the officer app, the relay and the dock talk. Written so an outside module maker can build against it. Nothing here has run on hardware yet.

## Who talks to whom
```
officer page (browser)  <--HTTPS-->  relay (server function)  <--WebSocket, dock dials out-->  dock (ESP32)
```
- The dock opens an outbound secure WebSocket to the relay, so the browser never calls the dock directly (an HTTPS page cannot call a local address) and no inbound port is opened.
- The officer signs in to the agency's sign-in (OpenID Connect). The relay checks the sign-in, then signs the approval. **The page never holds the signing key.** The dock holds the same key in its own config, never in git.
- The wire format is one JSON object per message. Transport can change later (Wi-Fi first, Bluetooth LE after) without changing the messages.

## Envelope
Every message has:

| Field | Meaning |
|---|---|
| `v` | Protocol version, an integer. This document is `1`. A dock refuses a message with a `v` it does not know and answers with a `fault` of the same version it speaks. |
| `type` | `status`, `policy`, `passport`, `approval`, `release_result` or `fault` |
| `dock` | Dock id, such as `dock-01` |
| `seq` | Message counter from the sender, so gaps show up in the log |

Unknown extra fields are ignored. Unknown `type` values are answered with a `fault`.

## Reason codes
Refusals use the codes in [`reason-codes.json`](reason-codes.json). The page, the relay and the firmware all read that one file, so the lists cannot drift. A code is either always a block, or `agency`, meaning the agency may set it to `warn` or `block`.

## Drone limits (data, not code)
| Drone | Cartridge limit | Source |
|---|---|---|
| `X10-1` Skydio X10 | 271 g | 385 g attachment limit minus a 114 g drone mount, not tested |
| `M4TD-1` DJI Matrice 4TD | 122 g | 240 g published takeoff margin minus a 118 g drone mount, not tested |

The mount counts: latch, saddle, legs, straps and pads come out first, and the limit above is what is left for the cartridge. The smaller of two figures binds: the published takeoff margin (590 g for the X10) and the maker's attachment limit (385 g). The department's real drone list is not confirmed yet, so this table is provisional. The gate refuses anything at or over the limit of the drone it is loaded on.

A light or standard **kit** is a label for people. It is never a check: the passport's grams and the load cell decide.

## Messages

### `status` (dock to relay, every 5 s and on any change)
```json
{
  "v": 1, "type": "status", "dock": "dock-01", "seq": 118,
  "state": "idle",
  "clock": { "synced": true, "epoch": 1796000000 },
  "drone": "X10-1",
  "slots": [
    { "slot": 0, "module": "NAL-01", "present": true },
    { "slot": 1, "module": "FLT-01", "present": true },
    { "slot": 2, "module": null, "present": false }
  ],
  "rails": { "v5": 5.02, "v12": 12.1 },
  "fw": "0.1.0"
}
```
During a swap the dock also sends a short `status` with `state: "swapping"` and `step`, the move that is starting (`carousel`, `lift` or `endstop`).

`state` is one of `offline` (from the relay, when the dock is not connected), `idle`, `checking`, `armed`, `swapping`, `releasing`, `fault`.

### `policy` (relay to dock, on connect and on change)
Which agency rule applies to each `agency` code. Codes not listed here always block.
```json
{
  "v": 1, "type": "policy", "dock": "dock-01", "seq": 2,
  "agency": "example-pd",
  "rules": { "expiry": "warn", "charge": "block" },
  "minCharge": 50,
  "warnCharge": 20
}
```
`warn` lets the check pass but is recorded and shown to the officer. `warnCharge` is the lowest charge that may be set to warn instead of block.

### `passport` (dock to relay, one per cartridge, after every check)
```json
{
  "v": 1, "type": "passport", "dock": "dock-01", "seq": 119,
  "slot": 0, "module": "NAL-01", "moduleType": "NAL",
  "drone": "X10-1",
  "grams": 159, "expires": "2027-08", "charge": 88, "seated": true,
  "kit": "light", "lot": "DEMO-NAL-01", "agency": "Example PD",
  "checks": [
    { "code": "mass", "ok": true, "detail": "159 g under 271 g" },
    { "code": "expiry", "ok": true, "detail": "expires 2027-08" },
    { "code": "charge", "ok": true, "detail": "88 %, minimum 50 %" },
    { "code": "seat", "ok": true, "detail": "seat switch closed" }
  ],
  "verdict": "go",
  "reasons": []
}
```
`kit` is `light` or `standard`. `lot` is the maker's or agency's lot number and `agency` is who dispensed the module, so a recall or a medical review can trace it. All three are optional and shown to people; none of them can make a check pass.

`verdict` is `go`, `warn` or `blocked`. `reasons` lists the codes behind a `warn` or `blocked`.

A **Lite** module has a tag but no battery, board or latch. Its passport has `lite: true`, `charge: null` and `seated: false`, and those two checks pass because there is nothing to check. The dock still checks mass, date, tag, weight and the signed approval, but arms nothing: the drone lands and a person opens the strap. The dock takes `lite` from its own list, never from a message.

A refusal on mass for the 4TD:
```json
{
  "v": 1, "type": "passport", "dock": "dock-01", "seq": 131,
  "slot": 1, "module": "FLT-01", "moduleType": "FLT",
  "drone": "M4TD-1",
  "grams": 263, "expires": "2029-06", "charge": 95, "seated": true,
  "checks": [
    { "code": "mass", "ok": false, "detail": "263 g over 122 g (DJI Matrice 4TD, published takeoff margin, not tested by us)" },
    { "code": "expiry", "ok": true, "detail": "expires 2029-06" },
    { "code": "charge", "ok": true, "detail": "95 %, minimum 50 %" },
    { "code": "seat", "ok": true, "detail": "seat switch closed" }
  ],
  "verdict": "blocked",
  "reasons": ["mass"]
}
```

### `approval` (relay to dock)
The signed one-time approval. The officer's sign-in decides who may request one; the relay signs it.
```json
{
  "v": 1, "type": "approval", "dock": "dock-01", "seq": 7,
  "msg": "{\"v\":1,\"sub\":\"badge-4471\",\"iat\":1796000100,\"exp\":1796000700,\"win\":120,\"nonce\":\"9f3a61c2d4b87e10\",\"incident\":\"INC-4100\",\"module\":\"NAL-01\",\"drone\":\"X10-1\"}",
  "sig": "0f1e2d3c4b5a69788796a5b4c3d2e1f00112233445566778899aabbccddeeff0"
}
```
- `msg` is a string. `sig` is the HMAC-SHA256 of the exact bytes of `msg`, as 64 lowercase hex characters. The dock checks the signature **before** it parses `msg`, so it never trusts an unsigned field.
- `sub` is the officer's identity from the agency sign-in. `iat` and `exp` are seconds since 1970. Validity is `exp - iat`, at most 600.
- `win` is the **release window** in seconds, from 1 to 300. The dock forwards the same signed message to the cartridge over the Bluetooth LE link (wire r2). The cartridge checks the signature itself, starts its own timer when it accepts the message, opens its latch only inside `win`, and closes again when the window ends. It enforces this even if the dock or the link fails afterwards. The cartridge has no clock, so `win` is a duration, not a time. It remembers the `iat` of the newest approval it took and refuses anything signed at that second or earlier, so an old approval cannot be used again. Surviving a power loss needs that `iat` kept in the cartridge's non-volatile memory; there is no cartridge firmware yet, only the rule and its test.
- The dock refuses the release unless all of these hold:
  1. signature matches the key in the dock's config (`token_forged`)
  2. `module`, `drone` and `incident` match the swap in progress (`token_wrong`)
  3. the time is before `exp`, allowing 30 s of clock skew (`token_expired`)
  4. the `nonce` has not been seen (`token_replayed`)
- The dock needs a trusted clock. It gets time over NTP and raises `clock_unknown` until it has it. With no trusted time it refuses every approval.
- Nonces are kept in RAM for 660 s (600 s validity plus 30 s of skew either side). They do not survive a reboot. That is safe only because the dock refuses any approval with an `iat` before the time it first synced after booting. This relies on the NTP time being right: NTP is not authenticated, so someone who can spoof it on the dock's network could set the clock back at boot and weaken this check.

### `release_result` (dock to relay)
```json
{
  "v": 1, "type": "release_result", "dock": "dock-01", "seq": 120,
  "incident": "INC-4100", "module": "NAL-01", "drone": "X10-1", "sub": "badge-4471",
  "ok": true, "blockedAt": null, "reasons": [],
  "steps": [
    { "name": "carousel", "tMs": 2100, "wire": "w6" },
    { "name": "lift", "tMs": 3900, "wire": "w5" },
    { "name": "nfc", "tMs": 4300, "wire": "r1" },
    { "name": "weigh", "tMs": 5200, "wire": "w8" },
    { "name": "token", "tMs": 5300, "wire": "r2" },
    { "name": "endstop", "tMs": 26000, "wire": "w9" },
    { "name": "release", "tMs": 61000, "wire": "w11" }
  ]
}
```
The times are an example. The firmware does not send `tMs` yet.

The lift stops below the drone for `nfc`, `weigh` and `token`, because the tag reader is under the deck. Any refusal there puts the module back in its cup. After a good token the release finger pushes the mount's slide open, the lift goes to the top (`endstop`), and the finger lets go. `release` is logged only after the lift drops 10 mm and the scale has lost the module's weight, which shows that the latch holds. If it has not, the answer is `jam`. The lift goes to its bottom switch at the start of every swap, so the first swap after a power loss finds its height again. There is no brake, so a power loss may let a raised lift fall. There are no centering arms: fixed corner guides place the drone.

Optional fields: `warns` lists the agency codes that were let through with a warning, and `rail` has the highest 5 V and 12 V current seen against the supply's limit.

A refusal has `ok: false`, the step in `blockedAt`, and a code in `reasons`:
```json
{
  "v": 1, "type": "release_result", "dock": "dock-01", "seq": 121,
  "incident": "INC-4101", "module": "FLT-01", "drone": "X10-1", "sub": "badge-4471",
  "ok": false, "blockedAt": "token", "reasons": ["token_replayed"],
  "steps": [
    { "name": "carousel", "tMs": 2100, "wire": "w6" },
    { "name": "lift", "tMs": 3900, "wire": "w5" },
    { "name": "nfc", "tMs": 4300, "wire": "r1" },
    { "name": "weigh", "tMs": 5200, "wire": "w8" }
  ]
}
```

### `fault` (either side)
```json
{
  "v": 1, "type": "fault", "dock": "dock-01", "seq": 122,
  "code": "clock_unknown",
  "detail": "No NTP reply since boot. Approvals are refused until the clock is set.",
  "recoverable": true
}
```
The dock goes to `state: "fault"`, keeps the latch closed, and reports until the cause clears. A lost link (`link_lost`) never opens the latch: with the relay gone, the dock does nothing.

## Order of a normal release
1. Page asks the relay for a suggestion and a passport check; relay forwards `status` and `passport` from the dock.
2. Officer reviews and presses approve. The relay checks the sign-in and sends `approval`.
3. Dock runs the swap, checks tag, weight and the approval, and answers `release_result`.
4. The relay writes the audit log: officer `sub`, time, incident, module, result.

## Page to relay (HTTP)
The bench relay in `firmware/relay/relay.mjs` runs this today against simulated docks. It also takes a real dock at `/dock`: start it with `AEGIS_DOCKS="dock-01:<code>"`, the dock's own `AEGIS_HMAC_KEY`, and a certificate the dock trusts (`AEGIS_TLS_CERT`, `AEGIS_TLS_KEY`, `AEGIS_HOST`). The dock sends its code as `Authorization: Bearer <code>` when it dials in. This is tested with a stand-in dock over a real socket, not with the ESP32.

The relay sends the approval only to a connected, idle dock. If the dock stops answering after that, the relay reports an error and does not guess, because the module may have moved.

| Call | Body | Answer |
|---|---|---|
| `GET /state` | | `{ sub, docks: [{ real, status, passports }] }` |
| `GET /audit` | | `{ rows }`, each linked to the one before by its hash |
| `POST /approve` | `{ incident, module, drone, win? }` | `{ result }`, a `release_result` or `fault`, with `real: true` from a real dock. It waits for the whole swap |
| `POST /reject` | `{ incident, module, drone }` | `{ ok: true }` |

Every call needs `Authorization: Bearer <access code>`. The relay works out `sub` from the code and ignores any name in the body. It writes `requested` to the log before it signs, so if the log cannot be written nothing moves. The signed token never goes back to the page. Errors: 400 bad input, 401 code not accepted, 403 other website, 413 too large, 429 too many requests, 500 look at the dock first.

## Versioning
Adding a field or a message type is not a version change. Changing the meaning of a field, or the signing rule, is `v: 2`. A dock that sees a higher `v` replies with a `fault` and does nothing else.

## What is not in version 1
Bluetooth LE framing, encryption of the cartridge chip link, and key rotation. The key is set by hand in the dock config for now.
