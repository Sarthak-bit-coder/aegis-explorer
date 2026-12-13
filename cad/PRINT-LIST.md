# Print list

37 different parts, 72 pieces, about **77 hours** and **726 g PLA + 829 g PETG** by the Anycubic Slicer's own estimate (nothing printed or weighed yet; weigh each part into `weigh-in.csv` and the "Measured" column fills in) (Kobra 3 Max, 0.4 nozzle, 0.20 mm Standard). The test piece is extra.

- The STL files in `out/stl` are already turned the right way up. Do not rotate them.
- Supports: only the two parts marked "yes" (tree supports, 40 degrees).
- The carousel disc is 382 mm wide, so it needs the Kobra 3 Max bed (420 mm). It is the only part that does.
- Settings: slicer default, except the four parts marked "strong": 4 walls and 40 % infill, because they carry the load. Grams and times below already use those settings.
- Printer tolerance: holes are drawn 0.3 to 0.4 mm over size, inserts 4.0 mm. **Print `tolerance-test-plate.stl` and `tolerance-test-tongue.stl` in PETG first** (29 g, about 1 h 20 min) and follow `TOLERANCES.md`.

| File | Pieces | Material | Size mm | Supports | Slicer g each (estimate) | Measured g each | Time each | Build step | Settings |
|---|---|---|---|---|---|---|---|---|---|
| corner-bracket.stl | 8 | PETG | 52 x 52 x 34 | no | 12 | not weighed | 37m 44s | 2 | default |
| end-stop-post-bottom.stl | 1 | PETG | 34 x 14 x 53.5 | no | 6 | not weighed | 43m 0s | 3 | default |
| lift-motor-bracket.stl | 1 | PETG | 100 x 45 x 56 | no | 30 | not weighed | 1h 13m 3s | 3 | default |
| rod-clamp-bottom.stl | 2 | PETG | 74 x 28 x 22 | no | 12 | not weighed | 34m 4s | 3 | default |
| lead-nut-bracket.stl | 1 | PETG | 29 x 60 x 28 | no | 8 | not weighed | 33m 28s | 4 | default |
| lift-carriage.stl | 1 | PETG | 112.3 x 208 x 117 | no | 114 | not weighed | 6h 17m 28s | 4 | strong |
| lift-platform.stl | 1 | PETG | 37 x 110 x 13 | yes | 17 | not weighed | 53m 47s | 4 | default |
| end-stop-post-top.stl | 1 | PETG | 34 x 14 x 65 | no | 7 | not weighed | 51m 51s | 5 | default |
| nfc-reader-bracket.stl | 1 | PLA | 70 x 54 x 36 | no | 15 | not weighed | 54m 48s | 5 | default |
| rod-clamp-top.stl | 2 | PETG | 72 x 28 x 62 | no | 22 | not weighed | 1h 13m 4s | 5 | default |
| carousel-hub.stl | 1 | PLA | 196 x 196 x 20 | no | 122 | not weighed | 5h 10m 38s | 6 | default |
| carousel-index-post.stl | 1 | PETG | 50.9 x 55.3 x 176 | no | 43 | not weighed | 2h 46m 31s | 6 | default |
| carousel-stand.stl | 1 | PLA | 156 x 156 x 136 | no | 156 | not weighed | 6h 42m 54s | 6 | default |
| index-plunger.stl | 1 | PETG | 8 x 8 x 19.1 | no | 1 | not weighed | 5m 53s | 6 | default |
| index-pull-knob.stl | 1 | PETG | 14 x 14 x 11.7 | no | 1 | not weighed | 8m 47s | 6 | default |
| carousel-cup.stl | 5 | PLA | 78 x 138 x 30 | no | 30 | not weighed | 1h 8m 14s | 7 | default |
| carousel-disc.stl | 1 | PLA | 380.7 x 382 x 6 | no | 223 | not weighed | 9h 31m 13s | 7 | default |
| charge-post.stl | 5 | PETG | 34 x 8.2 x 40.3 | no | 6 | not weighed | 36m 25s | 7 | default |
| cable-clip.stl | 6 | PETG | 24 x 12 x 10 | no | 1 | not weighed | 8m 44s | 8 | default |
| electronics-tray.stl | 1 | PLA | 90 x 190 x 7 | no | 41 | not weighed | 1h 44m 21s | 8 | default |
| landing-corner-guide.stl | 4 | PETG | 74 x 74 x 40 | no | 33 | not weighed | 1h 19m 27s | 9 | default |
| release-finger.stl | 1 | PETG | 39 x 16 x 6 | no | 2 | not weighed | 6m 25s | 9 | default |
| release-servo-post.stl | 1 | PLA | 52 x 51.5 x 101 | no | 18 | not weighed | 1h 39m 57s | 9 | default |
| panel-foot-3-mm.stl | 2 | PETG | 40 x 7 x 28 | no | 4 | not weighed | 24m 43s | 10 | default |
| panel-foot-6-mm.stl | 2 | PETG | 40 x 10 x 28 | no | 5 | not weighed | 25m 35s | 10 | default |
| panel-turn-button-3-mm.stl | 2 | PETG | 31 x 14 x 8 | no | 2 | not weighed | 7m 20s | 10 | default |
| panel-turn-button-6-mm.stl | 2 | PETG | 31 x 14 x 11 | no | 2 | not weighed | 9m 30s | 10 | default |
| module-lid.stl | 2 | PETG | 130 x 70 x 9 | no | 15 | not weighed | 37m 40s | 11 | strong |
| module-tub.stl | 2 | PETG | 130 x 70 x 57.5 | no | 25 | not weighed | 1h 32m 45s | 11 | default |
| pouch-frame.stl | 2 | PETG | 126 x 70 x 40 | yes | 17 | not weighed | 58m 17s | 11 | default |
| pouch-latch-arm.stl | 1 | PETG | 23.5 x 26 x 5 | no | 1 | not weighed | 4m 55s | 11 | default |
| drone-mount-latch-core.stl | 1 | PETG | 129 x 121.9 x 16 | no | 36 | not weighed | 1h 42m 28s | 12 | strong |
| latch-slide.stl | 1 | PETG | 116 x 24 x 6 | no | 10 | not weighed | 28m 4s | 12 | strong |
| mount-foot.stl | 4 | PETG | 14 x 14 x 20 | no | 1 | not weighed | 11m 49s | 12 | default |
| saddle-dji-matrice-4td.stl | 1 | PETG | 124 x 112 x 8.6 | no | 25 | not weighed | 1h 5m 24s | 12 | default |
| saddle-skydio-x10.stl | 1 | PETG | 124 x 100 x 8.6 | no | 21 | not weighed | 57m 36s | 12 | default |
| saddle-universal.stl | 1 | PETG | 150 x 120 x 8.6 | no | 34 | not weighed | 1h 29m 44s | 12 | default |
