# Bench demo script

Seven steps, about 90 seconds. It shows the one thing to remember: **the dock checks the cartridge, and nothing drops without a person's signed approval.**

## What you can film now
The dock here is **simulated**. The same seven steps can be filmed on the real dock once it is built. Until then, keep "Simulated dock" on screen for the whole clip, and never cut it together with the printed parts in a way that suggests they did this.

```
npm run demo
```
Press Enter for each step. Run `npm run demo -- --all` once first. It stops with an error if any step does the wrong thing.

## Before filming on the real dock
- Dummy contents only. Keep fingers and faces away from the lift and the latch, and have someone ready at the power switch.
- Weigh the good cartridge and write that weight into its passport. The dock refuses it if the scale is more than 15 g off.
- Prepare three bad ones: one whose passport says more than 233 g, one that expired in October 2026, and one you can leave off its seat.
- Film the dock, the latch and the screen in the same shot. Say the date out loud. Do not cut inside a step.
- If a step goes wrong, keep the clip and write it on `docs/bench/refusal-sheet.html`.

## The steps
| # | Do | The dock must | Say |
|---|---|---|---|
| 1 | Load the good cartridge and approve it | Release once | "Right weight, in date, charged and seated, and a person approved it. So it releases." |
| 2 | Load the heavy one (over 233 g) and approve it | Refuse: `mass` | "Too heavy for this drone. It never leaves, even with an approval." |
| 3 | Load the expired one and approve it | Refuse: `expiry` | "Expired. Nobody had to remember to check." |
| 4 | Load one that is not seated and approve it | Refuse: `seat` | "Not seated, so not safe to fly." |
| 5 | Load the good one and send a forged approval | Refuse: `token_forged` | "This approval was signed with the wrong key. The latch stays shut." |
| 6 | Send the approval from step 1 again | Refuse: `token_replayed` | "This one was real, but it was already used. Each approval works once." |
| 7 | Approve it again as a person | Release once | "A new approval from a person, and it releases." |

## What not to say
- Not "it works" or "it is tested" while the dock is simulated. Say "in our simulation".
- Not "the AI decides". The officer decides. The AI offers a suggestion when the call is clear, and stays quiet when it is not.
- If you give an AI number, give all of it: on 100 made-up calls it had never seen, the keyword rules and the trained AI together were right on 53 of 80, left 27 to the officer and were never wrong.
