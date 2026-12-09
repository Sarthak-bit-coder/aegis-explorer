# Officer app test report

Run on 9 December 2026 on the team's Windows PC. Every dock here is **simulated**, every call is made up, and nothing has been tested with real hardware, a real tag, a flying drone or a real dispatcher. Each section names the command, so anyone can repeat it.

## Summary
| Check | Result |
|---|---|
| Unit tests (`npm test`) | 232 of 232 pass |
| Officer, fleet and module page tests in a browser | 31 of 31 pass |
| Whole website in a browser | 71 of 72 pass with three tests at a time. The other one (counting numbers on the Overview) passed when run alone, so it is a timing problem under load |
| Bad cartridges and approvals refused | 30 of 30, latch shut every time |
| Good ones mixed in | 5 of 5 released once |
| Random swaps with faults | 1,000 run, 0 wrong outcomes |
| Suggestion engine on 100 calls it had never seen | 30 of 80 right, **50 of 80 silent**, 0 wrong module, 20 of 20 silent when no module helps |
| Firmware | Compiles. Its updated tests **have not run** |

## 1. Suggestion engine
`node tests/bench/ai-benchmark.mjs` and `--holdout`. Each set has 80 calls that need a module and 20 that need none. The plain rule is a short keyword list where the first match wins.

| Set | Engine | Right | Wrong module | Silent | Quiet when no module helps |
|---|---|---|---|---|---|
| Unseen | Before this work | 3 of 80 | 0 | 77 | 20 of 20 |
| **Unseen** | **Now** | **30 of 80** | **0** | **50** | **20 of 20** |
| Unseen | Plain rule | 36 of 80 | 1 | 43 | 15 of 20 |
| Practice | Before this work | 2 of 80 | 0 | 78 | 20 of 20 |
| Practice | Now | 70 of 80 | 0 | 10 | 20 of 20 |
| Practice | Plain rule | 40 of 80 | 3 | 37 | 14 of 20 |

What this means:
- The engine needed two exact keywords, so it stayed silent on nearly every natural call. The sample calls in the demo hid that.
- **Quote the unseen row, not the practice row.** The word lists were improved after seeing the practice set, so 70 of 80 flatters it.
- It is cautious rather than clever. On unseen calls it finds slightly fewer answers than the plain rule, but it never sent a module to a stolen purse or a leaking ceiling, and the plain rule made 6 such mistakes.
- Word lists will not fix the silence. A language model on a server could, and the second-opinion endpoint is ready for one, but no key is set, so **no language model was measured here**.
- Because it is often silent, officers can now choose the module themselves. Before, a silent engine meant no launch at all.
- Claude wrote both sets. Real calls are messier, so expect lower numbers until a dispatcher supplies real ones.

## 2. Refusal log
`node tests/bench/refusal-log.mjs`. 35 cycles: five each of expired, overweight, low charge, weight mismatch, forged, replayed and good. Data is in `bench/refusal-log.csv`, marked `simulated`. Print `bench/refusal-sheet.html` to repeat the same cycles by hand once the dock is built.

## 3. Stress
`node --expose-gc tests/bench/stress.mjs 10`. The relay is the real program over HTTP. The rule in every run: latch openings must equal approvals reported as released.

| Run | Result |
|---|---|
| 50 incidents approved at the same moment | 2 released (one per drone), 48 refused, 2 latch openings, log intact |
| 500 approve and reject cycles | 250 released, 250 rejected, 250 latch openings, log intact, median 4 ms, 99th percentile 10 ms |
| One approval replayed 1,000 times | 1 latch opening |
| Dock or cartridge offline | Refused, 0 latch openings, the request is still in the log |
| 1,000 random swaps with jams, brown-outs, missing cartridges and lost links | 252 released, 748 refused, 0 wrong |
| 10 minute soak | 232800 swaps, 0 wrong, 8579 relay requests, 0 failed, log of 8579 intact, heap 12 to 15 MB |

## 4. Faults these tests found, now fixed
| Found | Why it mattered | Fix |
|---|---|---|
| The tag check did not know the second dock's cartridges | No launch on the Matrice 4TD could ever be approved | It reads the whole fleet's stock |
| A silent suggestion stopped the launch | Most natural calls ended there | The officer can choose the module |
| A cartridge stopped working after 32 approvals and forgot them all on power loss | It would fail in service, and an old approval could have worked again | It remembers when its newest approval was signed and refuses anything older |
| The X10 limit ignored our own bracket | A cartridge up to 70 g too heavy could pass | 315 g: Skydio's 385 g attachment limit minus the 70 g bracket |

## 5. Security audit
No keys were found in the repository's recent history, `npm audit` reports no known vulnerable packages, and text from calls, web sources and the AI is shown as text, never as markup.

| Finding | Level | Status |
|---|---|---|
| The page signed approvals with a public demo key | High | Fixed when the relay is connected. Without it the page says it is demo signing |
| The AI endpoint had no rate limit, so a visitor could run up a bill once a key is set | High | Limited per visitor and in total. Counted per server copy, so set a spend limit too |
| A malformed `Origin` header crashed the endpoint, and a missing one got past the check | Medium | Both refused |
| No time limit on the AI call | Low | 15 seconds |
| No security headers on the site | Medium | Added in `vercel.json`, and the browser tests run under them |
| Two tabs could write over each other's log entries, and a damaged log broke the page | Medium | Writes take turns. A damaged log is reported and stops approvals |
| An officer name could run as a formula in the exported spreadsheet | Low | Escaped |
| The officer id is typed, not proven | High | **Open.** Needs the agency's sign-in |
| A plain tag can be copied | Medium | **Open.** The NTAG 424 DNA check is written but never tried on a real tag |

## 6. Not tested
- **Firmware tests.** Windows Application Control on this PC blocks the test program. An earlier version passed 20 of 20. The current version compiles with no warnings, and GitHub will run its tests and the ESP32 build after a push.
- Real hardware, Bluetooth between dock and cartridge, a real tag, and any flight.
- Masses: every one is a slicer figure or an estimate. Weigh the parts.
- A language model, because no key is set.
- A formal accessibility audit, and the pages on a real phone.
