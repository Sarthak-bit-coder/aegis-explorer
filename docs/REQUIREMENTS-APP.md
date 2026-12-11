# App requirements

What each part must do, how it is checked, and what is still missing. "Tested" names the test that fails if the requirement breaks. Everything is a bench design: nothing has flown, no module has been weighed, and no real department uses it.

## 1. Officer approval page (`Module/Police app software/index.html`)
| # | Requirement | Status |
|---|---|---|
| O1 | The officer chooses the module. The AI suggests one with its evidence when the call is clear, and otherwise says so and leaves the choice open. It never approves | Tested: `bench.test.js`, `police.spec.js` |
| O2 | An officer can choose any module type, whether or not the AI spoke, and every later check still runs | Tested: `police.spec.js` |
| O3 | Names the drone and the module to send, says in plain words what that choice gains and gives up | Tested: `fleet.test.js`, `police.spec.js` |
| O4 | Approve stays off until the tag matches and the weather is not a no-go. Missing weather is shown as unknown, not as good | Tested: `police.spec.js` |
| O5 | Needs an officer id to approve or reject. One press is one approval | Tested: `police.spec.js` |
| O6 | Sends only a rounded location to outside services, and nothing when live data is off | Tested: `police.spec.js` |
| O7 | Works by keyboard, on a phone and in light and dark | Checked by eye at 390 and 1280 px. No formal accessibility audit yet |
| O8 | The officer is identified by the agency's sign-in | **Missing.** The id is typed, or comes from a bench access code |

## 2. Fleet page (`fleet.html`)
| # | Requirement | Status |
|---|---|---|
| F1 | Shows every module on every drone as go, warn or blocked, in words, with the reason | Tested: `fleet.spec.js` |
| F2 | Takes the bracket out of each drone's limit. Mass always blocks | Tested: `fleet.test.js` |
| F3 | An agency may set only expiry and low charge to warn, and every warning is logged | Tested: `fleet.test.js`, `dock-sim.test.js` |
| F4 | Scores drone and module pairs by time, kit, weight margin and time on scene, and shows the weights | Tested: `fleet.test.js`. The weights are our judgement and need a responder to review them |
| F5 | Never offers a drone that cannot reach the scene, stay 10 minutes and return with 20 % left | Tested: `fleet.test.js`. Uses makers' lab figures and ignores wind |
| F6 | Warns on expiry, low charge, and a missing lot number or agency | Tested: `fleet.test.js` |
| F7 | Keeps a log where any edit or removal in the middle is caught | Tested: `fleet.test.js`. Cutting entries off the end is not caught in the browser copy |
| F8 | Reads live status from real docks | **Missing.** Shows sample data |

## 3. Approval and signing (`approval.js`, `firmware/PROTOCOL.md`)
| # | Requirement | Status |
|---|---|---|
| S1 | One approval covers one officer, incident, module and drone, lasts at most 10 minutes and works once | Tested: `dock-sim.test.js` |
| S2 | The signature is checked before any field is read | Tested: `dock-sim.test.js` |
| S3 | The browser, relay and firmware use the same limits | Tested: `parity.test.js` |
| S4 | The signing key is never in the page | Met when the relay is connected. Without it the page signs with a public demo key and says so |
| S5 | Keys can be replaced without reflashing | **Missing.** Set by hand for now |

## 4. Relay (`firmware/relay/relay.mjs`)
| # | Requirement | Status |
|---|---|---|
| R1 | Works out the officer itself and ignores any name the page sends | Tested: `dock-sim.test.js` |
| R2 | Writes the request to the log before anything moves. No log, no release | Tested: `dock-sim.test.js` |
| R3 | Refuses other websites, wrong codes, oversized and malformed requests, and floods | Tested: `dock-sim.test.js` |
| R4 | Will not start on a weak key or an edited log | Tested: `dock-sim.test.js` |
| R5 | Talks to a real dock over a secure WebSocket | **Built, not run on hardware.** The relay takes a dock that shows its own code, and a stand-in dock passes the tests. The first dock has no carousel motor: a person turns it when asked |

## 5. Dock simulator (`dock-sim.js`)
| # | Requirement | Status |
|---|---|---|
| D1 | Speaks the real protocol and runs the same eight steps as the firmware | Tested: `dock-sim.test.js` |
| D2 | Can fake a jam, brown-out, wrong tag, wrong weight, missing cartridge, dead link, low battery and lost clock | Tested: 13 faults in `dock-sim.test.js`, 1,000 random swaps in `tests/bench/stress.mjs` |
| D3 | No refusal ever leaves a latch open or a cartridge armed | Tested: the same |

## 6. Firmware (`firmware/`)
| # | Requirement | Status |
|---|---|---|
| W1 | Refuses on an unknown clock, a failed sensor, a lost link or a placeholder key | Tests written. The first 20 passed; the updated set has not run, because Windows blocks the test program on the team's PC. GitHub runs it after a push |
| W2 | The cartridge checks the signature itself, times its own window, and starts and fails closed | The same |
| W3 | An old approval stays refused after the cartridge loses power | The rule is in the code. The line that saves the number to flash belongs to the cartridge firmware, which is not written |
| W4 | Dock and cartridge talk over Bluetooth LE | **Missing.** Until it exists every real swap stops at the approval step, on purpose |
| W5 | Detects a copied tag with the NTAG 424 DNA signature | Code matches NXP's published example. Never tried on a real tag |
| W6 | Reads the 5 V and 12 V rails | Uses proposed pins 36 and 39, which are not in the wiring list yet |

## 7. Module kit (`modules/`, `docs/MODULE-SPEC-v1.md`)
| # | Requirement | Status |
|---|---|---|
| M1 | A definition that breaks a limit is refused with the reason, in the page and in CI | Tested: `registry.test.js`, `modules.test.js`, `police.spec.js` |
| M2 | A valid new module works in the whole chain with no code change | Tested: `registry.test.js` |
| M3 | Every purpose has a light and a standard kit, and the light one says what it leaves out | Tested: `fleet.test.js` |

## 8. AI second opinion (`api/second-opinion.js`)
| # | Requirement | Status |
|---|---|---|
| A1 | Advisory text only. It cannot approve, block or change a module | Tested: `field.test.js` |
| A2 | The key stays on the server, and the page says so when there is none | Tested: `field.test.js`. No key is set, so it is off |
| A3 | Refuses other sites, floods and slow answers | Tested: `field.test.js`. Counted per server copy, so set a spend limit before adding a key |
