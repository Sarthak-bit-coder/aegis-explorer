import { defineConfig } from 'vite';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { partHash, sharedSource } from './scripts/model-hash.mjs';
import { zip } from './scripts/zip.mjs';

// Lists CAD exports in public/models so the site only requests files that exist (no 404s).
// Models made by `npm run models` (listed in manifest.json) are used only while the code they came from is unchanged,
// so editing params.js or a part file falls back to the code model until the models are rebuilt.
function aegisModels() {
  const id = 'virtual:aegis-models', rid = '\0' + id;
  return {
    name: 'aegis-models',
    resolveId: (i) => (i === id ? rid : null),
    // In `npm run dev`, re-check which models are fresh when their source changes, and reload the page.
    handleHotUpdate({ file, server }) {
      if (!/src[\\/](params\.js|parts[\\/]|engine[\\/]materials\.js)/.test(file)) return;
      const mod = server.moduleGraph.getModuleById(rid);
      if (mod) { server.moduleGraph.invalidateModule(mod); server.ws.send({ type: 'full-reload' }); }
    },
    load(i) {
      if (i !== rid) return null;
      const dir = 'public/models';
      const manifest = existsSync(`${dir}/manifest.json`) ? JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8')) : {};
      const base = sharedSource();
      const fresh = (f) => { const pid = f.replace(/\.\w+$/, ''); return !(pid in manifest) || manifest[pid] === partHash(pid, base); };
      const files = existsSync(dir) ? readdirSync(dir).filter((f) => /\.(glb|stl|obj)$/i.test(f) && fresh(f)) : [];
      return `export default ${JSON.stringify(files)};`;
    },
  };
}

// Downloads: the print files (cad/out/stl, in print position), the cutting files for the wood and acrylic (cad/out/cut) and a zip of
// all of them are served at /stl/. They stay in cad/out (no second copy in the repo); the build copies them into dist/stl/.
function aegisDownloads() {
  const id = 'virtual:aegis-assets', rid = '\0' + id;
  const list = (dir, ext) => (existsSync(dir) ? readdirSync(dir).filter((f) => ext.test(f)) : []);
  const files = new Map([['stl', /\.txt$/], ['cad/out/stl', /\.stl$/], ['cad/out/cut', /\.(dxf|csv)$/]].flatMap(([dir, ext]) => list(dir, ext).map((f) => [f, `${dir}/${f}`])));
  // The CAD exports (STEP, the whole-assembly GLB) are served at /cad/. They are not put in the print-files zip.
  const cad = new Map([['cad/out/step', /\.(step|zip)$/], ['cad/out/glb', /\.glb$/]].flatMap(([dir, ext]) => list(dir, ext).map((f) => [f, `${dir}/${f}`])));
  // The 80-byte header of each print file says whose design it is and its licence.
  const NOTE = 'Aegis Explorer team. Hardware licensed CERN-OHL-P v2. Bench design, not tested.'.padEnd(80).slice(0, 80);
  const read = (path) => { const d = readFileSync(path); if (path.endsWith('.stl')) d.write(NOTE, 0, 'latin1'); return d; };
  let zipped = null;
  const zipFile = () => (zipped ||= zip([...files].map(([name, path]) => ({ name, data: read(path) }))));
  const type = (f) => ({ stl: 'model/stl', zip: 'application/zip', dxf: 'image/vnd.dxf', csv: 'text/csv' })[f.split('.').pop()] || 'text/plain';
  return {
    name: 'aegis-downloads',
    resolveId: (i) => (i === id ? rid : null),
    load: (i) => (i === rid ? `export default ${JSON.stringify({ files: [...files.keys()], cad: [...cad.keys()], renders: list('public/renders', /\.jpg$/).map((f) => f.slice(0, -4)) })};` : null),
    configureServer(server) {
      server.middlewares.use('/cad', (req, res, next) => {
        const f = decodeURIComponent((req.url || '').split('?')[0].replace(/^\//, ''));
        if (!cad.has(f)) return next();
        res.setHeader('Content-Type', f.endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream'); res.end(readFileSync(cad.get(f)));
      });
      server.middlewares.use('/stl', (req, res, next) => {
        const f = decodeURIComponent((req.url || '').split('?')[0].replace(/^\//, ''));
        if (f === 'aegis-print-files.zip') { res.setHeader('Content-Type', type(f)); return res.end(zipFile()); }
        if (!files.has(f)) return next();
        res.setHeader('Content-Type', type(f)); res.end(read(files.get(f)));
      });
    },
    generateBundle() {
      for (const [f, path] of files) this.emitFile({ type: 'asset', fileName: `stl/${f}`, source: read(path) });
      for (const [f, path] of cad) this.emitFile({ type: 'asset', fileName: `cad/${f}`, source: readFileSync(path) });
      this.emitFile({ type: 'asset', fileName: 'stl/aegis-print-files.zip', source: zipFile() });
    },
  };
}

// `npm run preview` sends the same security headers as the live site, so the browser tests catch a rule that breaks a page.
const headers = Object.fromEntries(JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers.map((h) => [h.key, h.value]));

// Relative base so the build works on GitHub Pages project URLs and on Vercel.
// The officer app is not part of this site. It is its own private website: vite.officer.config.js.
export default defineConfig({
  base: './',
  plugins: [aegisModels(), aegisDownloads()],
  preview: { headers },
  build: { rollupOptions: { input: { main: 'index.html', aegis: 'aegis.html', explore: 'explore.html' } } },
});
