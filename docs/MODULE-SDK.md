# Module SDK: build your own Aegis cartridge

An Aegis module is a self-powered cartridge: a printed shell, a small battery and chip, a payload, and a **passport** the dock reads before launch. A drone with an adapter plate can carry any module under its weight limit. The full standard is in [MODULE-SPEC-v1.md](MODULE-SPEC-v1.md); this page is the short how-to.

## 1. Write the definition
Copy `modules/example-hypothermia.json`:

| Field | Rule |
|---|---|
| `spec` | `1`, the version of the module spec. Optional |
| `type` | Three capital letters, not already used (BLD, NAL, COM, FLT are taken) |
| `name` | What it is, 3+ characters |
| `keywords` | 2+ lowercase words the dispatcher might say; none may belong to another module |
| `research` | One honest line: why this helps and what is unverified |
| `payloadG` | Payload grams, 1–300. Shell, electronics and payload together must stay under 199 g to fly on the Skydio X10. That is its limit with 20 % kept back and our drone mount taken off. A bigger drone such as the DJI Matrice 350 has room for 2039 g. The Build a module page works out your total |
| `kit` | Optional, `light` or `standard`. A label for people, never a check |
| `reference` | Optional public article title |
| `replaces` | The carousel has 5 slots; name the passport your module swaps out |
| `modules[]` | One passport per physical cartridge: `id` like `HYP-01`, `expires` `YYYY-MM`, `charge` 0–100. Optional `lot` and `agency` for tracing a recall |

## 2. Check it
`node modules/check.mjs` applies the same rules as `registerModule()` in `Module/Police app software/registry.js`, plus the sharing rules. The failure message says which limit you broke.

## 3. Try it
Paste the definition into the Build a module page to see what to fix and which drones can carry it. Then open the officer app (`Module/Police app software/`), plug in your definition, and type an incident that uses your keywords. The AI suggests the module; you still have to sign the approval to release it.

## Share it
On the Build a module page, press Share on GitHub when the check passes. Or copy `modules/template.json.txt` to `modules/<name>.json` and open a pull request. Sharing also needs `author`, `license` and `contents`, as listed in section 7 of the spec. `node modules/check.mjs` runs the same check on your computer.

## 4. Build it
Print the cartridge shell from the Print page. Print one lid and one corner bracket first as a test. The passport chip, charging pads and studs are the same on every module, so only the pouch changes.

## What the dock will refuse
Over-mass, expired, low-charge or unseated cartridges, and any release without a fresh signed approval.

## Talking to the dock
Messages between the officer app, the relay and the dock are in [firmware/PROTOCOL.md](../firmware/PROTOCOL.md). Refusal codes are in `firmware/reason-codes.json`.
