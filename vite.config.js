import { defineConfig } from 'vite';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { partHash, sharedSource } from './scripts/model-hash.mjs';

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

// `npm run preview` sends the same security headers as the live site, so the browser tests catch a rule that breaks a page.
const headers = Object.fromEntries(JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers.map((h) => [h.key, h.value]));

// Relative base so the build works on GitHub Pages project URLs and on Vercel.
// The officer approval site (Module/Police app software) is a second page built beside the explorer.
export default defineConfig({
  base: './',
  plugins: [aegisModels()],
  preview: { headers },
  build: { rollupOptions: { input: { main: 'index.html', aegis: 'aegis.html', explore: 'explore.html', police: 'Module/Police app software/index.html', fleet: 'Module/Police app software/fleet.html', build: 'Module/Police app software/build.html' } } },
});
