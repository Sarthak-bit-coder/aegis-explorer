# Module SDK: build your own Aegis cartridge

An Aegis module is a self-powered cartridge: a printed shell, a small battery and chip, a payload, and a **passport** the dock reads before launch. Any drone that has an adapter plate can carry any module, so a new module works on every supported drone.

## 1. Write the definition
Copy `modules/example-hypothermia.json`:

| Field | Rule |
|---|---|
| `type` | Three capital letters, not already used (BLD, NAL, COM, FLT are taken) |
| `name` | What it is, 3+ characters |
| `keywords` | 2+ lowercase words the dispatcher might say; none may belong to another module |
| `research` | One honest line: why this helps and what is unverified |
| `payloadG` | Payload grams, 1–300. Shell (93 g) + electronics (41.4 g) + payload must stay under the 385 g drone limit, so payload ≤ 250 g |
| `reference` | Optional public article title |
| `replaces` | The carousel has 5 slots; name the passport your module swaps out |
| `modules[]` | One passport per physical cartridge: `id` like `HYP-01`, `expires` `YYYY-MM`, `charge` 0–100 |

## 2. Check it
`npm test` runs `tests/modules.test.js`, which applies the same rules as `registerModule()` in `Module/Police app software/registry.js`. The failure message says which limit you broke.

## 3. Try it
Open the officer app (`Module/Police app software/`), plug in your definition, and type an incident that uses your keywords. The AI suggests the module; you still have to sign the approval to release it.

## 4. Build it
Print the cartridge shell from the Print tab (Wave 0 calibration first). The passport chip, pogo pins and latch are shared with every module, so only the payload insert changes.

## What the dock will refuse
Over-mass, expired, low-charge or unseated cartridges, and any release without a fresh signed approval.

## Talking to the dock
Messages between the officer app, the relay and the dock are in [firmware/PROTOCOL.md](../firmware/PROTOCOL.md). Refusal codes are in `firmware/reason-codes.json`.
