# Aegis call parser (free, local)

Reads a **made-up** 911 call transcript and returns structured fields. It never approves a release, picks a drone or prepares a module: those stay with the officer app's keyword rules and the weight, charge and expiry checks, and the officer always chooses. Every output has `decides: false`.

## Result on the app's 100 held-out calls (`tests/bench/holdout.json`)

| Engine | Right (of 80) | Wrong | Left to officer | Quiet when no module helps |
|---|---|---|---|---|
| App engine today | 30 | 0 | 50 | 20 of 20 |
| Plain keyword rule | 36 | 1 | 43 | 15 of 20 |
| **Trained local classifier (threshold 0.85)** | **41** (37 at first, 39 after the hand-written calls) | **0** | **43** | **20 of 20** |
| Same, threshold 0.6 | 53 | 1 | 26 | 20 of 20 |
| **Classifier + Ollama qwen2.5:3b** (team laptop, CPU, ~2.9 s per call) | **65** | **0** | **15** | 19 of 20 (offered a bleeding kit for a broken ankle) |
| Gemini pass | not measured | | | |

`node ai/call-parser/bench/eval.mjs --threshold 0.85 --misses` repeats it.

### 100 hand-written emergency calls (`data/emergency100.json`)
100 new made-up calls over 54 emergency types (cardiac arrest, hazmat, tornado, avalanche, carbon monoxide, hunting accident, flood surge and more), 28 of which need no module. Written separately from the holdout, no shared lines.
- Before any training on them, the classifier got 27 of 72 right, 0 wrong, and was quiet on all 28 that need none.
- 70 of them were then added to training. On the 30 kept back (`--set emergency-test`): 9 of 21 right (was 6), 0 wrong, quiet 9 of 9. On the old holdout: 39 of 80 (was 37), 0 wrong, quiet 20 of 20.
- 30 calls is a small test, so treat the gain as a direction, not a precise number. Honest caveats:
- Claude wrote both the training calls and the holdout. Real calls are messier.
- While building, the first 20 holdout lines (bleeding calls) were visible, which may have nudged the word lists. No tuning was done against holdout scores after that.
- Every miss is a silent one (left to the officer). Most are calls with words the training set never had: "OD'd", "hydrocodone", "marooned", "silo", "walkie talkies".

## How it works
1. `data/generate.py` writes 6,000 labelled synthetic calls (train 5,400, dev 600): template calls, compositional calls (cause + body part + outcome picked separately), 40% noisy (fillers, typos, cut-off calls, `[inaudible]`, all caps), 8% deliberately ambiguous, and 30% that need no module. `data/keywords.json` is the module keyword list.
2. `src/train.mjs` trains a logistic-regression classifier on words, word pairs and character pieces (so typos still match). **Under a second on a laptop CPU, no GPU, no download.** Output `src/weights.json` is 250 KB and runs in the browser.
3. `src/parser.js` adds rule-based fields: call type, injuries, hazards, location.

This is the "train a small model on a lot of words" step, done the cheapest way. A LoRA fine-tune of a language model was not done: it needs a GPU and a model download, and the classifier already beats the app with zero wrong answers. The Ollama pass closed most of the gap without any fine-tuning, so LoRA is not needed now.

## JSON interface
```js
import { loadModel, parseCall } from './ai/call-parser/src/parser.js';
loadModel(weightsJson);                 // once
parseCall("uh my son took a bunch of pills and is not breathing, we are at 1420 Oak Street")
// { callType: "overdose", injuries: ["not breathing"], hazards: [], location: "1420 Oak Street",
//   moduleHint: "NAL",            // null when unsure: the officer decides
//   noModuleLikely: false, confidence: 0.995, ranking: [{module, p}, ...],
//   keywordsFound: { NAL: ["pills", "not breathing"] }, decides: false, source: "local-classifier" }
```
`parseCallLLM(text, { backend: 'ollama' | 'gemini' })` in `src/llm.js` returns the same shape. It keeps a model's module only when the model says it is sure and the local classifier does not disagree, and falls back to the local result if the model is down.

## Ollama vs Gemini free tier
| | Ollama (e.g. `qwen2.5:3b`, `llama3.2:3b`) | Gemini API free tier |
|---|---|---|
| Cost | Free | Free, with per-minute and per-day limits that vary by model ([limits](https://ai.google.dev/gemini-api/docs/rate-limits)) |
| Privacy | Text never leaves the PC | Free-tier prompts may be used by Google to improve products and read by reviewers ([terms](https://ai.google.dev/gemini-api/terms)). Synthetic calls only |
| Needs | About 2 GB download, 8 GB RAM, about 1 to 3 s per call on CPU | An API key from AI Studio and internet |
| Works at the demo | Yes, offline | Only with Wi-Fi |
| Fit for Aegis | **Best story for judges** ("runs on the dock PC, no call data leaves") | Fine for testing, weak privacy story for 911 |

Recommendation: ship the local classifier as the default (instant, offline), and add Ollama as the optional second pass. Use Gemini only for quick experiments on synthetic calls.

To measure the LLM pass: install Ollama, `ollama pull qwen2.5:3b`, then `node ai/call-parser/bench/eval-llm.mjs ollama`.

## Wider vocabulary (Dec 10)
A fresh blind set, `data/blind100.json` (64 need a module, 34 need none), was written and committed **before** this change and never trained on. Then the generator got wider word lists from public sources (DEA drug slang and opioid names, EMS complaint wording, water rescue and search-and-rescue terms) and more look-alike calls that need no module. 9,000 synthetic calls now.

| Test set | Before | After |
|---|---|---|
| blind100 | 26 of 64, 1 wrong, quiet 34 of 34 | **34 of 64, 0 wrong**, quiet 34 of 34 |
| emergency-test (30) | 9 of 21, 0 wrong | 11 of 21, 0 wrong |
| holdout (100) | 39 of 80, 0 wrong | 41 of 80, 0 wrong |

Real 911 transcripts are not public for privacy reasons, so this is still all synthetic.
