# How the site should look and feel

**In one line:** a calm technical reference that a judge can skim and a builder can work from.

## Look
- White page, navy ink, one blue. Blue means "you can click this" or "this is data". Red means a warning or a refusal. Green means it fits or passed, always with words.
- Fraunces for page and section headings, Inter for everything else. Body text is 15 px or larger and about 65 characters wide.
- The product is the picture: the live 3D dock, Blender renders of the same parts, and real screenshots of the app. No stock photos, no pretend field photos, no drawings of officers.
- Thin lines instead of heavy boxes. Cards only for things you can open or compare. Corners are 6 to 10 px.
- Dark mode is a real second theme with its own steps, chosen by the visitor.

## Layout
- The Aegis homepage and the explorer share a top bar with four menus: Explore, Build, Use, The case. The company homepage has its own bar: Aegis, Officer app, GitHub, Open source, About us, Our team. Both lists live in `src/data/pages.js`. On narrow screens the menus fold behind one button.
- One idea per section, with a heading that says the point. The picture sits beside the text it explains.
- Tables hold the facts. Wide tables scroll inside their own box, never the page.

## Motion
- Controls answer within 150 ms. Pages fade in over 200 ms. Blocks rise 16 px once as they come into view.
- Charts draw once. The dock turns slowly until you touch it.
- With reduced motion on, everything is simply there. Nothing depends on an animation to be understood.

## Words
- Short sentences and common words. Say what is estimated next to the number.
- Never say "first", "only" or "any drone". Nothing has flown, and every page has to leave that clear.

## Tokens
Colours, type and timing are the custom properties at the top of `src/styles/main.css`. Page layouts are in `src/styles/pages.css`. Charts use `--accent-btn` for data, `--ink` for limits and `--line` for grids.
