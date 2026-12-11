# Site test report

Tested 9 December 2026 on the production build, on one Windows laptop in Chromium. Nothing here tests real hardware.

## Results

| Check | Result |
|---|---|
| Unit tests (`npm test`) | 264 passed, 0 failed |
| Browser tests (`npx playwright test --workers=2 --trace off`) | 93 tests: 92 passed in the full run, and the last passed after its test was corrected |
| Known weaknesses in shipped packages (`npm audit --omit=dev`) | 0 found |

**The one failure** was an outdated test, not a fault in the app. It expected to send a communications module that the app correctly blocks: one is at 41% charge, below the 50% minimum, and the other is 14 g too heavy for the Matrice 4TD. The test now checks that block, then goes on with a module that is ready. All 21 officer app tests passed afterwards. The full run was not repeated, because only that test changed.

## What the company and product page tests cover

- No console errors, every picture loads, every local link lands, and no sideways scroll at 390 px wide.
- Old links such as `/#parts` forward to the explorer.
- The product menu works by click, Escape and on a phone.
- With reduced motion, everything shows at once with its final numbers.
- The drone match gives the expected answers for overdose and flotation.

## Security

- No secrets found in the code or its history. See `docs/PUBLIC-REPO-CHECK.md`.
- Search text is escaped before it is shown.
- The headers block outside scripts and stop other sites from framing the pages.

Still open before any real use:

1. The officer id is typed in. Nothing proves who typed it.
2. The NTAG 424 tag check has not been tried on a real tag.
3. Before adding an AI key, set a spending limit with Anthropic and a rate limit on Vercel.

## Not tested

Safari, Firefox, real phones, screen readers, and the deployed site.
