# Slicer report

Generated 2026-12-09 by `node scripts/slicer-test.mjs`. **Untested on a printer**: this only shows that the slicer accepts the files and what it makes of them.

## Setup

- Slicer: Anycubic Slicer Next 2.0.0.7, found at `~\Documents\AnycubicSlicerNext\AnycubicSlicerNext.exe`.
- Command line: **works**, headless, with `--load-settings "<machine>;<process>" --load-filaments "<filament>" --slice 0 --outputdir <folder> <file.stl>`. It prints almost nothing, so success is judged by the G-code it writes. `--help` printed no text.
- Profiles (system, v1.3.2611.15): Anycubic Kobra 3 Max 0.4 nozzle, 0.20mm Standard, Generic PETG / Generic PLA. Slicer defaults otherwise (no supports, default infill). Your own tuned settings are not used.
- Each part was sliced alone in its print pose; each plate is single-material (PETG and PLA never share a plate).

## Result

**28 of 28 files sliced cleanly; 0 need a look.** A file counts as clean when the slicer wrote G-code, its tallest layer matches the model height (within 0.25 mm), and its footprint is inside the 420 x 420 mm bed.

| File | Filament | Result | Layers | Max Z mm | Filament g (slicer) | Model estimate g (30 % infill) | Est. time | Slice time | Notes |
|---|---|---|---|---|---|---|---|---|---|
| part_cart-shell-upper | PETG | sliced | 150 | 30 (model 30.0) | 30.16 | 39.5 | 1h 25m 21s | 26 s |  |
| part_cart-shell-lower | PETG | sliced | 150 | 30 (model 30.0) | 34.54 | 48.6 | 1h 33m 0s | 9 s |  |
| part_cart-rail-block | PETG | sliced | 94 | 18.8 (model 18.8) | 20.08 | 22.9 | 55m 55s | 4 s |  |
| part_cart-catch | PETG | sliced | 50 | 10 (model 10.0) | 0.83 | 1.0 | 7m 51s | 2 s |  |
| part_cart-hook | PETG | sliced | 35 | 7 (model 7.0) | 0.55 | 0.7 | 4m 55s | 2 s |  |
| part_cart-tray | PLA | sliced | 27 | 5.4 (model 5.4) | 8.05 | 9.9 | 23m 6s | 3 s |  |
| part_cart-battery-sled | PLA | sliced | 42 | 8.4 (model 8.5) | 4.7 | 5.1 | 13m 17s | 3 s |  |
| part_cart-cradle | PLA | sliced | 200 | 40 (model 40.0) | 11.65 | 14.9 | 51m 51s | 6 s |  |
| part_cart-cradle-light | PLA | sliced | 110 | 22 (model 22.0) | 10.27 | 13.5 | 36m 26s | 5 s |  |
| part_drone-plate | PETG | sliced | 62 | 12.4 (model 12.4) | 29.71 | 34.8 | 1h 16m 35s | 3 s |  |
| part_m4td-plate | PETG | sliced | 62 | 12.4 (model 12.4) | 29.71 | 34.8 | 1h 16m 35s | 2 s |  |
| part_adapter-plate | PETG | sliced | 90 | 18 (model 18.0) | 55.07 | 63.7 | 2h 18m 53s | 3 s |  |
| part_lift-carriage | PETG | sliced | 180 | 36 (model 36.0) | 73.68 | 85.7 | 3h 23m 12s | 6 s |  |
| part_rod-clamp-bottom | PETG | sliced | 100 | 20 (model 20.0) | 8.71 | 10.3 | 26m 27s | 3 s |  |
| part_rod-clamp-top | PETG | sliced | 110 | 22 (model 22.0) | 7.32 | 8.6 | 24m 19s | 2 s |  |
| part_lift-motor-bracket | PETG | sliced | 280 | 56 (model 56.0) | 29.25 | 30.8 | 1h 13m 11s | 6 s |  |
| part_carousel-motor-bracket | PLA | sliced | 350 | 70 (model 70.0) | 36.54 | 43.1 | 2h 11m 14s | 10 s |  |
| part_release-pin-holder | PETG | sliced | 470 | 94 (model 94.0) | 19.6 | 23.5 | 1h 32m 19s | 3 s |  |
| part_nfc-mount | PLA | sliced | 410 | 82 (model 82.0) | 21.59 | 24.9 | 1h 34m 30s | 3 s |  |
| part_load-cell-mount | PLA | sliced | 100 | 20 (model 20.0) | 10.84 | 12.4 | 36m 7s | 2 s |  |
| part_corner-bracket | PLA | sliced | 150 | 30 (model 30.0) | 7.74 | 8.8 | 33m 48s | 2 s |  |
| plate_wave0_petg_plate1 | PETG | sliced | 150 | 30 (model 30.0) | 96.51 |  | 4h 22m 9s | 20 s |  |
| plate_wave1_petg_plate1 | PETG | sliced | 150 | 30 (model 30.0) | 356.09 |  | 16h 19m 32s | 56 s |  |
| plate_wave1_petg_plate2 | PETG | sliced | 470 | 94 (model 94.0) | 66.72 |  | 3h 39m 3s | 8 s |  |
| plate_wave1_pla_plate1 | PLA | sliced | 42 | 8.4 (model 8.5) | 51.29 |  | 2h 17m 0s | 6 s |  |
| plate_wave2_petg_plate1 | PETG | sliced | 280 | 56 (model 56.0) | 119.08 |  | 5h 27m 12s | 15 s |  |
| plate_wave2_pla_plate1 | PLA | sliced | 410 | 82 (model 82.0) | 224.61 |  | 11h 11m 8s | 31 s |  |
| plate_wave3_petg_plate1 | PETG | sliced | 62 | 12.4 (model 12.4) | 59.71 |  | 2h 39m 54s | 4 s |  |


## Slicer grams against the mass estimate

The slicer's filament use (default infill) is often well under the 30 % infill estimate that `docs/FIT-REPORT.md` uses, so the fit report's "loaded cartridge over 250 g" and "differs from the Print tab" findings are probably too pessimistic. For example the two housing halves use about 94 g in the slicer against 130 g estimated, close to the 40 g each the Print tab assumed. Weigh a real print before trusting either number.

## What this does not tell you

- It does not preview supports, bridges, overhangs or thin walls. Open the files in the slicer and look (checklist below).
- Filament grams and times are the slicer's estimates with default settings, not measurements.
- Nothing has been printed. Treat every number as a starting point.

## Manual checklist (do this once in the slicer window)

1. Open `plates/wave0_petg_plate1.stl` (from the zip). Machine: Anycubic Kobra 3 Max, 0.4 nozzle, 0.20 mm Standard, PETG.
2. Check the model is not shown in red or yellow (no open edges or floating parts warning).
3. Preview the layers: the dovetail tongue and sockets should show no support, the 60 degree overhang may sag (that is what it tests).
4. Look at the hole gauge and insert gauge: round holes with no fill inside, walls at least two lines thick.
5. Look at the housing half: bridges over the sled slot and light pipes should be short.
6. Repeat for one plate of Wave 1 and one of Wave 2. Check the estimated time and filament against the Print tab.
7. Print Wave 0 first. Record which rail clearance, hole size and insert hole worked, then update `src/print/printParams.js`.
