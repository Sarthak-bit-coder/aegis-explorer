# Where the 3D models come from

The real CAD is in `cad/` (Python, build123d). `cad/README.md` says how to change and export it. The website only shows what the CAD exports.

## Parts with CAD

- `src/data/cad.json` lists each CAD part: its id, where it sits (`homes`) and which file it uses (`files`).
- `public/models/<id>.glb` holds the shape, in millimetres, Y up, around the part's own origin. `cad/site_glb.py` writes both.
- These parts have no code model. If the CAD changes, export it again. Do not edit the GLB files by hand.

## Parts without CAD

Wires, the approximate drones, bench tools and the status display are drawn by `src/parts/<id>.js`. `npm run models` can polish a few of them in Blender. `public/models/manifest.json` remembers which code each polished model came from, so an old one is never shown.

## Print and cutting files

The build copies `cad/out/stl` and `cad/out/cut` to `/stl/` on the website, plus one zip of everything. Each STL is already turned the way it should be printed. `src/data/prints.json` has the weights and times from the slicer.

## After a CAD change

1. Run the exports named in `cad/README.md`.
2. Run `npm run show` and `npm run show:stills` for the homepage models and pictures.
3. Run `npm run render` for the product pictures and `npm run renders` for the part pictures (both need Blender 4.2 or newer; set `BLENDER` to its path if it is not the Microsoft Store install).
4. Run `npm run audit`, `npm test` and `npm run e2e`.

Screw holes and part fits are checked in the CAD itself (`cad/aegis/check.py`). Nothing has been printed, weighed or assembled yet.
