# Printer tolerances

Sizes are in millimetres and are already drawn into the CAD. Do not scale the files. Nothing has been printed yet, so these are starting values until the test piece confirms them.

## What the CAD uses

| Fit | Real part | Size drawn | Room |
|---|---|---|---|
| M2 screw, passes through | 2.0 | 2.4 | 0.4 |
| M3 screw, passes through | 3.0 | 3.4 | 0.4 |
| M4 screw, passes through | 4.0 | 4.5 | 0.5 |
| M5 stud or screw, passes through (module lid, lift carriage) | 5.0 | 5.3 to 5.6 | 0.3 to 0.6 |
| M2 screw that cuts its own thread | 2.0 | 1.6 to 1.7 | tight on purpose |
| M3 brass insert, melted in | 4.6 outside | 4.0, 5.7 deep or more | tight on purpose |
| M3 nut pocket, across the flats | 5.5 | 5.8 | 0.3 |
| M5 nut pocket in the module lid | 8.0 | 8.15 | 0.15, so it cannot turn |
| Carbon tube in the mount, glued | 6.0 | 6.3 | 0.3 for the epoxy |
| 8 mm rod in its clamp | 8.0 | 8.3 | 0.3, closed by the pinch screw |
| Latch slide in the drone mount | | | 0.29 each side, 0.20 above and below |
| Carousel index pin in its post | 8.0 | 8.5 | 0.25 all round |
| Module in its carousel cup | 130 x 70 | 132 x 72 | 1.0 each side |

The gaps for the rod, slide and index pin were measured on the finished model with `tolerance.py`.

## Set the printer once

Print `tolerance-test-plate.stl` and `tolerance-test-tongue.stl` in PETG at 0.20 mm (29 g, about 1 h 20 min). Every row has three sizes. Notches mark them 1, 2 and 3, and **number 2 is the size in the CAD**.

| Row, from the bottom edge | 1 | 2 (CAD) | 3 | It should feel like |
|---|---|---|---|---|
| M3 screw | 3.2 | **3.4** | 3.6 | Drops through |
| M3 insert | 3.9 | **4.0** | 4.1 | Sits on top, goes in only with the iron |
| M4 screw | 4.3 | **4.5** | 4.7 | Drops through |
| Carbon tube | 6.15 | **6.3** | 6.45 | Slides in by hand |
| 8 mm rod | 8.15 | **8.3** | 8.45 | Slides in by hand |
| M5 nut | 8.0 | **8.15** | 8.3 | Presses in by hand and does not turn |
| Tongue in the side slots, room each side | 0.2 | **0.3** | 0.4 | Slides freely without rattling |

- **Number 2 fits:** print everything as it is.
- **Only number 3 fits:** holes come out small. In the slicer, under Quality, raise "X-Y hole compensation" by 0.05 and print the plate again.
- **Number 1 already fits loosely:** holes come out big. Lower the same setting by 0.05.
- **Holes fit but the tongue sticks:** outsides come out big. Set "X-Y contour compensation" to -0.05.
- Change one setting at a time. Use the same setting for every part, and test again after changing filament.

## Log

| Date | Filament | Which number fit, row by row | Setting changed | Good to print? |
|---|---|---|---|---|
| | | | | |
