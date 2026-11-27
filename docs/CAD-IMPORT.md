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
