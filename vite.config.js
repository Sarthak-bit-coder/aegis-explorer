import { defineConfig } from 'vite';
import { existsSync, readdirSync } from 'node:fs';

// Lists CAD exports in public/models so the site only requests files that exist (no 404s).
function aegisModels() {
  const id = 'virtual:aegis-models', rid = '\0' + id;
  return {
    name: 'aegis-models',
    resolveId: (i) => (i === id ? rid : null),
    load(i) {
      if (i !== rid) return null;
      const dir = 'public/models';
      const files = existsSync(dir) ? readdirSync(dir).filter((f) => /\.(glb|stl|obj)$/i.test(f)) : [];
      return `export default ${JSON.stringify(files)};`;
    },
  };
}

// Relative base so the build works on GitHub Pages project URLs and on Vercel.
export default defineConfig({ base: './', plugins: [aegisModels()] });
