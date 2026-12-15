# Aegis CAD

The dock, the module and the drone mount as real solids, written in Python with [build123d](https://github.com/gumyr/build123d). All sizes are millimetres.

- `out/step`: open these in Fusion, Onshape or Blender (with a STEP add-on). `out/stl`: print files, already turned the right way up. `out/glb-site`: one file per website part id, with `id-map.csv` saying what replaces what. `out/glb`: the whole assembly in one file. `out/cut`: full-size board outlines and the hole table.
- `ORDER-LIST.md`, `PRINT-LIST.md`, `TOLERANCES.md`, `SCREWS.md`, `BUILD-GUIDE.md`, `WHAT-CHANGED.md`, `DRONE-FIT.md`, `STRENGTH.md`.

## Rebuild

```
python -m venv .venv
.venv/Scripts/pip install "build123d==0.13.0" trimesh pillow "scikit-learn==1.6.1"   # 1.6.1: newer scikit-learn DLLs are blocked on some Windows PCs
.venv/Scripts/python chk.py        # clashes, screw lengths, loose parts, latch
.venv/Scripts/python printset.py   # STL files, then Anycubic Slicer
.venv/Scripts/python export.py     # STEP, GLB, DXF
.venv/Scripts/python site_glb.py   # website files (needs build/homes.json, the site's part positions)
.venv/Scripts/python docs.py       # part lists, SCREWS.md and FINAL-ORDER-LIST.csv
.venv/Scripts/python fits.py       # drone table, and weigh-in.csv
python modules_list.py                # MODULES-PARTS.md: per-module parts, kits and cost for 1 to 4 modules (plain Python)
python order_final.py                  # ORDER-FINAL.csv: dock plus 3 modules, one order (plain Python)
python carousel.py                    # CAROUSEL.md: torque, move time and 12 V current for the motorised carousel (plain Python)
.venv/Scripts/python pack.py       # STL zip and zipped full-assembly STEP (run after export.py)
.venv/Scripts/python md_to_html.py # build/BUILD-PLAN.html
.venv/Scripts/python strength.py   # STRENGTH.md, load and margin per part
```

The two PDFs do not rebuild by themselves. After `docs.py` or a `BUILD-PLAN.md` change, print them again (Git Bash, from `cad/`):

```
for f in BUILD-PLAN FINAL-ORDER-LIST; do "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless --no-pdf-header-footer --print-to-pdf="$(cygpath -w "$PWD/$f.pdf")" "file:///$(cygpath -m "$PWD/build/$f.html")"; done
```

`chk.py` moves the dock through a full swap (lift at eight heights, carousel at five angles) and reports any two solids that overlap. It also pushes the lift 1 mm sideways to look for rubbing, checks that every screw has enough thread, and that every part traces back to the base.

## Weights

Every gram is labelled `measured`, `slicer` or `estimate`. Nothing is printed or weighed yet, so all are slicer or estimate. Weigh each part on a scale and type it into the `measured g each` column of `weigh-in.csv` (one piece, no supports, no screws). Then run `fits.py` and `docs.py`: `DRONE-FIT.md` and `PRINT-LIST.md` switch those lines to measured and the module and mount totals update. Rerunning keeps what you typed.
