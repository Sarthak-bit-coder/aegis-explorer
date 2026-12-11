"""DRONE-FIT.md: which module and payload each drone can lift, from slicer grams plus estimates. Nothing here has been weighed."""
import json
P = {r['id']: r['slice']['grams'] for r in json.load(open('out/print.json'))}
lid = P['mod-lid']
MOD = round(P['mod-tub'] + lid + P['mod-frame'] + P['mod-latch'] + 37 + 27)       # electronics 37 with the boost converter, screws and inserts 27
core = P['latch-core'] + P['latch-slide'] + 4 * next(v for k, v in P.items() if k.startswith('foot')) + 14 + 14 + 8   # legs, straps, pads and screws
MOUNT = {k: round(core + P[f'saddle-{k}']) for k in ('x10', 'm4td', 'any')}
D = [('DJI Mavic 3T', 130, 'any', 'takeoff limit 1,050 g minus 920 g', 'https://enterprise.dji.com/mavic-3-enterprise/specs'),
 ('Parrot ANAFI USA', 144, 'any', 'takeoff limit 644 g minus 500 g', 'https://www.parrot.com/en/drones/anafi-usa/technical-specifications'),
 ('DJI Matrice 4T', 200, 'm4td', 'stated by DJI', 'https://enterprise.dji.com/matrice-4-series/specs'),
 ('DJI Matrice 4TD', 240, 'm4td', 'takeoff limit 2,090 g minus 1,850 g. The limit is NOT confirmed', 'https://enterprise.dji.com/dock-3/specs'),
 ('DJI Matrice 30T', 299, 'any', 'takeoff limit 4,069 g minus 3,770 g', 'https://www.dji.com/support/product/matrice-30'),
 ('Autel EVO Max 4T', 379, 'any', 'takeoff limit 1,999 g minus 1,620 g', 'https://auteldrones.com/products/evo-max-4t'),
 ('**Skydio X10 (demo drone)**', 385, 'x10', 'attachment limit stated by Skydio', 'https://www.skydio.com/x10/technical-specs'),
 ('**Holybro X500 V2 kit (backup demo drone)**', 1000, 'any', 'stated by Holybro with a 5,000 mAh battery. Its shop page says 1,500 g without a battery', 'https://docs.holybro.com/drone-development-kit/px4-development-kit-x500v2'),
 ('Freefly Astro', 1500, 'any', 'stated by Freefly', 'https://freeflysystems.com/knowledge-base/what-is-the-maximum-payload-capacity-of-astro'),
 ('DJI Matrice 300 RTK', 2700, 'any', 'listed by a DJI dealer', 'https://www.heliguy.com/blogs/posts/dji-drone-payload-compatibility-and-maximum-payload-capacity-guide/'),
 ('DJI Matrice 350 RTK', 2700, 'any', 'stated by DJI', 'https://enterprise-insights.dji.com/blog/dji-matrice-400-vs.-m350-rtk-detailed-upgrade-overview'),
 ('Inspired Flight IF800', 3000, 'any', 'listed by a dealer, 1,500 g in normal use', 'https://measur.ca/products/inspired-flight-if800'),
 ('Freefly Astro Max', 3000, 'any', 'stated by Freefly', 'https://freeflysystems.com/astro/specs'),
 ('DJI Matrice 400', 6000, 'any', 'stated by DJI', 'https://enterprise.dji.com/matrice-400/specs')]
PAY = [('naloxone, one spray', 6), ('light bleed kit', 34), ('light radio', 36), ('naloxone, full kit', 42), ('bleed kit', 77), ('phone or radio', 100), ('light float', 110), ('full float', 222)]
def left(lim, k, mod): return lim - MOUNT[k] - mod
def txt(v):
    if v < 0: return f'no, {-v} g over'
    ok = [n for n, g in PAY if g <= v]
    return f'**{v} g**: ' + ('everything' if len(ok) == len(PAY) else 'up to ' + ok[-1] if ok else 'nothing we carry')  if v < 600 else 'everything'
o = [f"""# Which drones can carry the module

Printed grams come from the slicer. Electronics, screws, straps and payloads are estimates. **Nothing has been weighed, and nothing has flown.** The limits are the makers' published numbers, or takeoff limit minus drone weight where the maker gives no payload figure.

| Part | Grams, empty |
|---|---|
| Module: servo latch, battery, board, lights | about {MOD} |
| Drone mount, X10 saddle | about {MOUNT['x10']} |
| Drone mount, Matrice 4 saddle | about {MOUNT['m4td']} |
| Drone mount, universal saddle | about {MOUNT['any']} |

## Grams left for the payload

| Drone | Limit | Left for the payload |
|---|---|---|"""]
for n, lim, k, how, u in D: o.append(f'| {n} | {lim:,} g ([{how}]({u})) | {txt(left(lim, k, MOD))} |')
c = lambda mod, g: MOUNT['x10'] + mod + g
o.append(f"""
"Up to" means that payload and everything lighter than it. Payload estimates: {', '.join(f'{n} {g} g' for n, g in PAY)}.

## Total weight on the drone, by class (X10 mount)

| Total carried | What fits |
|---|---|
| Under 100 g | Nothing. The mount alone is {MOUNT['x10']} g |
| Under 250 g | The empty module only ({c(MOD, 0)} g) |
| Under 300 g | {', '.join(n for n, g in PAY if c(MOD, g) < 300)} |
| Under 500 g | Every payload, the full float included ({c(MOD, 222)} g) |

## Which to use for the demo

1. **Skydio X10**, borrowed from an agency. It is the drone the saddle was drawn for.
2. **Autel EVO Max 4T**, the closest match to the X10 among drones police already fly. Use the universal saddle.
3. **Holybro X500 V2**, a build-it-yourself kit that schools and drone clubs use. It lifts far more than we need. The kit costs about $769, so borrow one.

For a demo where the drone stays parked on the dock, any drone with a flat belly the straps can reach will do, whatever its limit.

## What to know

- This is weight only. Except for the X10 and Matrice 4 saddles, no belly shape has been modelled, and those two are guesses. Measure the drone before strapping anything on.
- Carrying the maximum cuts flight time and handling. Stay at least 20 % under the limit for a first flight. That rules out the Matrice 4T and 4TD.
- BRINC drones have their own payload dropper, so they are not in the table.
- There is one module design. The universal saddle straps it to any drone with a flat belly, so a new drone needs at most a new saddle and never a new module.
- The module's sides are open to save weight, so its boards are exposed. Do not fly it in rain.
- Too small: Mavic 3T and ANAFI USA. They would need a different, much smaller mount.""")
open('DRONE-FIT.md', 'w', encoding='utf-8').write('\n'.join(o) + '\n'); print(MOD, MOUNT)
