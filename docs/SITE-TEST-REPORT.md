# Site test report

Tested 9 December 2026 on the production build, on one Windows laptop in Chromium. Nothing here tests real hardware.

## Results

| Check | Result |
|---|---|
| Unit tests (`npm test`) | 253 passed, 0 failed |
| Browser tests (`npx playwright test --workers=2 --trace off`) | 87 passed, 1 failed |
| Known weaknesses in shipped packages (`npm audit --omit=dev`) | 0 found |

**The one failure** is `tests/police.spec.js:149`. The test picks a communications module and expects to go on. The app stops it: COM-01 is at 41% charge, below the 50% minimum, and COM-11 is 14 g too heavy for the Matrice 4TD. The app looks right and the test looks out of date. It is not fixed yet.

## What the company and product page tests cover

- No console errors, every picture loads, every local link lands, and no sideways scroll at 390 px wide.
- Old links such as `/#parts` forward to the explorer.
- The product menu works by click, Escape and on a phone.
- With reduced motion, everything shows at once with its final numbers.
- The drone match gives the expected answers for overdose and flotation.

## Security

- No secrets found in the site's code.
- Search text is escaped before it is shown.
- The headers block outside scripts and stop other sites from framing the pages.

Still open before any real use:

1. The officer id is typed in. Nothing proves who typed it.
2. The NTAG 424 tag check has not been tried on a real tag.
3. Before adding an AI key, set a spending limit with Anthropic and a rate limit on Vercel.

## Not tested

Safari, Firefox, real phones, screen readers, and the deployed site.
