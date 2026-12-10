# Design guide

One look for every Apex Aerodynamics and Aegis page. The values live in [src/styles/tokens.css](src/styles/tokens.css). Import that file; do not copy the numbers.

## Colour
| Use | Token |
|---|---|
| Dark page, raised dark panel, dark border | `--night`, `--night-2`, `--night-line` |
| Text on dark, quieter text on dark | `--snow`, `--fog` |
| Light band, light card, light border | `--paper`, `--card`, `--line` |
| Text on light, quieter text on light | `--ink`, `--slate` |
| The main action, its hover, and text on top of it | `--go`, `--go-hover`, `--on-go` |
| Orange words on a light ground | `--go-ink` |
| Passed, refused (on dark) | `--good`, `--bad` |

- Orange means "you can act here". Do not decorate with it.
- Text on an orange button is `--on-go` (near black). White on orange is too faint to read.
- Never show pass or refuse by colour alone. Say it in words.

## Type
Inter for everything. Headings: weight 650, letter spacing -0.035em, balanced wrapping. Body 15 to 17 px. Use tabular figures for numbers that line up.

## Shape
- Buttons are pills (`--pill`), 52 px tall on marketing pages and at least 44 px in tools.
- Panels use `--r` (18 px). Fields and small cards use 14 px.
- One main button per view. Others are outlined.

## Motion
- Ease with `--ease`. Feedback takes 150 to 250 ms.
- Motion shows a change of state or place. Nothing loops for decoration.
- With reduced motion on, everything appears at once and the 3D model jumps between views.
- 3D draws only while something is changing and on screen.

## Words
Short and plain. Say what is a render, an estimate or a guess.

## 3D stage
`src/show/stage.js` holds one camera pose per homepage chapter. Keep the whole dock and drone in frame in each one, on desktop and phone. After changing CAD run `npm run show`, then `npm run show:stills`.
