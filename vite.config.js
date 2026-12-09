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

// Relative base so the build works on GitHub Pages project URLs and on Vercel.
// The officer approval site (Module/Police app software) is a second page built beside the explorer.
export default defineConfig({
  base: './',
  plugins: [aegisModels()],
  build: { rollupOptions: { input: { main: 'index.html', police: 'Module/Police app software/index.html', fleet: 'Module/Police app software/fleet.html', build: 'Module/Police app software/build.html' } } },
});
