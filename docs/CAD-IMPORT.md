# Importing real CAD parts

Every part on the site starts as a procedural model in `src/parts/<id>.js`. When a CAD export for that part exists, the site uses it instead, with the part's material applied. Explode, drag, select and the swap animation keep working, because the part keeps its id and home position.

## Naming rule

Put one file per part in `public/models/`, named after the part id:

```
public/models/<id>.glb   (tried first)
public/models/<id>.stl   (then this)
public/models/<id>.obj   (then this)
```

The ids are the `id` values in `src/data/parts.json` under `meshes`, for example `adapter-plate`, `cart-shell-upper`, `carousel-disc` and `lift-carriage`. Every id has a matching `src/parts/<id>.js`, so the file list in that folder is a complete index.

The build lists what is in `public/models/`, so the site never requests a file that is not there. After you add a file, restart `npm run dev` or run `npm run build` again.

## Export settings (Fusion or Onshape)

1. **Units: millimeters.** One scene unit is 1 mm.
2. **One file per part.** For a part that has several copies, such as `corner-brackets` (8) or `slot-cups` (5), export the whole set in one file, laid out as it sits in the assembly.
3. **Origin at the part's home position.** The part's origin must be the point listed in the table below, in assembly coordinates. In Fusion, place the component so that point is at the origin, or set a custom origin, then export. In Onshape, use a mate connector at that point and export relative to it.
4. **Axes: Y up.** Fusion is Z-up by default, so tick "Y up" when exporting, or rotate the part -90° about X first. Onshape exports in Y-up for GLB.
5. **Format.** Use GLB if you can, because it is small and keeps normals. STL (binary) and OBJ also work. The site ignores colors in the file and applies the part's material.

## Coordinates

- Cartridge parts use cartridge coordinates: the origin is the centre of the 130 × 70 × 60 housing, X is along the 130 mm length, Y is up and Z is across.
- Dock parts use dock coordinates: the origin is on the floor under the lift axis, Y is up, the drone faces +Z, and the carousel sits toward -X.

The home position of each part is the `part([...])` call at the top of its `src/parts/<id>.js`. Heights come from `src/parts/_dock.js`, which derives them from `src/params.js`. For example:

| Part | Home position (mm) |
|---|---|
| `cart-shell-upper` | 0, 15, 0 (cartridge) |
| `cart-rail-block` | 0, 30, 0 (cartridge) |
| `base` | -30, 0, 0 (dock) |
| `deck` | 0, 380, 0, the deck underside (dock) |
| `adapter-plate` | 0, 484, 0, the adapter underside (dock) |
| `lift-carriage` | 0, 124, 0, the platform top at rest (dock) |
| `carousel-disc` | -130, 118, 0, the disc underside at the carousel centre (dock) |

## Keeping the site and the CAD in sync

All dimensions live in `src/params.js`. When the CAD changes a dimension, change it there too, and the procedural parts, layout, measurements and Print table follow. The values are placeholders until the CAD confirms them.

## Checking an import

Run `npm run dev`, open the Dock or Cartridge tab and select the part. If it appears in the wrong place, the export origin or the up axis is off. If it is 1000 times too small or too big, the units were meters, not millimeters.

## Blender models (`npm run models`)

`public/models` also holds models made by `npm run models`. It builds each part from its code model, runs it through Blender (smooth shading, weighted normals, and a 0.4 mm edge bevel on hero parts such as the cartridge shell, cups and brackets) and writes `<id>.glb`. The shapes and dimensions still come from `src/params.js` and `src/parts/`.

- `public/models/manifest.json` stores a hash of the code each model came from. If you change `params.js` or a part file, the site ignores that model and uses the code model until you run `npm run models` again. Real CAD exports are not in the manifest, so they always win.
- `npm run models:check` confirms each model sits where its code model does (bounding boxes within 0.5 mm).
- A real CAD export uses the same file name (`<id>.glb`). Delete the part's line from `manifest.json` when you drop one in.
- Needs Blender 4.2 or newer. Set `BLENDER` to its path if it is not the Microsoft Store install.
- Cartridges placed in the Dock, Swap and Overview scenes are assembled in code (`src/parts/_cartridge.js`), so they keep the code models there; the Cartridge tab uses the Blender models.

## Screw holes, STL files and the part audit

- **Holes.** `screw()` and `insert()` in `src/parts/_kit.js` also record a hole: 3.4 mm clearance, 8 mm deep for a screw; 4 mm, 5 mm deep for a heat-set insert. `npm run models` cuts them out of the printed plastic in Blender (boolean difference), so the Blender models and the STLs have real holes. The code models used as a fallback show the screw heads only.
- **STL files.** `npm run models` also writes one binary STL per part to `stl/<id>.stl`, in millimetres, in the part's own coordinates (each part sits at its own origin, not in its assembly position). Printed parts hold only the printed plastic (no screw heads or inserts); bought parts hold the whole model. Parts with moving children (the centering arms) get an STL but keep their code model on the site.
- **Ownership marks.** The GLB copyright field, the 80-byte STL header and `stl/OWNERSHIP.txt` carry the text in `scripts/ownership.json`. Edit that file (owner, notice, contact) before sharing. This marks the files; it cannot stop anyone saving a model the browser has downloaded.
- **`npm run audit`.** Builds every part and checks that each wired link starts and ends on the right parts, that every screw or insert on a printed part has a hole that lies on the part, and that no part is empty or mis-sized. It exits 1 on any failure. Mechanical stress checks (`npm test`) cover the load-carrying parts only.

## STL downloads and renders

`npm run models` also writes one STL per part to `stl/` and the site serves them at `/stl/<id>.stl`, plus `/stl/aegis-stl.zip` (built by `vite.config.js`). `npm run renders` writes `public/renders/<id>.jpg`. Both lists are read at build time, so a part with no STL or no render simply shows no link or image.
