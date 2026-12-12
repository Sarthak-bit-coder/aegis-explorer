"""Keep the two download files current. Run after export.py and printset.py.
out/aegis-stl-files.zip = every print file in out/stl. out/step/aegis-full-assembly.step.zip = the 17 MB full STEP (gitignored) zipped to 2.7 MB."""
import zipfile
from pathlib import Path
Z = lambda p: zipfile.ZipFile(p, 'w', zipfile.ZIP_DEFLATED, compresslevel=9)
with Z('out/aegis-stl-files.zip') as z:
    for f in sorted(Path('out/stl').glob('*.stl')): z.write(f, f.name)
with Z('out/step/aegis-full-assembly.step.zip') as z: z.write('out/step/aegis-full-assembly.step', 'aegis-full-assembly.step')
