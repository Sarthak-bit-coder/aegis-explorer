// Copies this app, and only the files it uses, into a folder that builds on its own, for the app's separate repo.
//   node "Module/Police app software/export-site.mjs" ../aegis-field-approval
// This repo stays the source: change the app here, then run this again. Nothing in the target is deleted.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = dirname(fileURLToPath(import.meta.url)), root = resolve(app, '../..'), out = process.argv[2] && resolve(process.argv[2]);
if (!out || !relative(root, out).startsWith('..')) throw new Error('Give a target folder outside this repo.');
const inRoot = (d) => readdirSync(join(root, d)).map((f) => join(root, d, f));
const REF = /(?:from\s*|import\s*\(?\s*|@import\s*|src=|href=|readFileSync\(new URL\()["']([^"'?#]+)/g;
const todo = [...inRoot('Module/Police app software'), ...inRoot('modules').filter((f) => f.endsWith('.json')), join(root, 'public/fonts/InterVariable.woff2'),
  ...['api/second-opinion.js', 'api/drone-lookup.js', 'docs/PHONE-AND-DRONE-LINKS.md', 'vite.officer.config.js', 'playwright.app.config.js', 'vercel.json', 'LICENSE', '.gitignore', 'tests/officer.test.js', 'tests/field.test.js', 'tests/fleet.test.js', 'tests/audit.test.js'].map((f) => join(root, f))];
const done = new Set();
while (todo.length) {
  const f = todo.pop();
  if (done.has(f) || !existsSync(f)) continue;
  done.add(f);
  if (!/\.(m?js|html|css)$/.test(f)) continue;
  for (const [, ref] of readFileSync(f, 'utf8').matchAll(REF)) if (ref.startsWith('.') && !/\/(index|aegis|explore)\.html$/.test(ref.replace('./', ''))) todo.push(resolve(dirname(f), ref));
}
const list = [...done].filter((f) => !f.endsWith('playwright.app.config.js') && !f.endsWith('export-site.mjs'));
for (const f of list) { const to = join(out, relative(root, f)); mkdirSync(dirname(to), { recursive: true }); cpSync(f, to); }

const own = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const save = (f, s) => writeFileSync(join(out, f), s);
save('package.json', `${JSON.stringify({ name: 'aegis-field-approval', version: '1.0.0', private: true, type: 'module', license: 'MIT',
  scripts: { dev: 'vite -c vite.officer.config.js', build: 'vite build -c vite.officer.config.js', preview: 'vite preview -c vite.officer.config.js', test: 'node --test tests/*.test.js' },
  devDependencies: { vite: own.devDependencies.vite } }, null, 2)}\n`);
const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
save('vercel.json', `${JSON.stringify({ buildCommand: 'npm run build', outputDirectory: 'dist-officer', framework: null, ...vercel }, null, 2)}\n`);
save('README.md', `# Aegis Field Approval

The officer's website for Aegis, a student design for a drone dock that loads the right emergency module. An officer reads the call, sees which module and drone fit, scans the module's tag and approves or rejects the launch.

**This is a demo.** The calls, people and stock are made up, the dock is simulated, sign-in has no passwords, and nothing here has flown. In an emergency, call 911.

## Run it
\`\`\`
npm install
npm run build
npm run preview
npm test
\`\`\`

## How a launch is decided
1. Keyword rules read the call. If the words are not clear, a person chooses.
2. Fixed rules check each module's date, charge, seat and weight against each drone, and recommend a pair.
3. A named person scans the tag and approves. Nothing moves without a signed approval.

A small AI trained on made-up calls gives a second reading after the keyword rules. It runs in the page, so call text stays on the device. It can suggest, never choose or approve.

## How it connects
- A link opens one call: \`/?call=INC-4101\`. The link holds only the call's ID.
- The approval log, signatures and dock run through the relay in [aegis-explorer](https://github.com/Sarthak-bit-coder/aegis-explorer), folder \`firmware/relay\`.
- Module designs come live from [aegis-modules](https://github.com/Sarthak-bit-coder/aegis-modules).
- The call AI comes from [aegis-explorer](https://github.com/Sarthak-bit-coder/aegis-explorer), folder \`ai/call-parser\`, where its training data and scores are.

## Where to change it
The app is kept in [aegis-explorer](https://github.com/Sarthak-bit-coder/aegis-explorer), under \`Module/Police app software\`, and copied here with \`export-site.mjs\`. Please open pull requests there.

## Licence
Code is MIT. Street shapes in \`demo-map.json\` are from OpenStreetMap contributors under the ODbL.
`);
console.log(`${list.length + 2} files in ${out}`);
for (const f of list.map((f) => relative(root, f).split(sep).join('/')).filter((f) => !f.startsWith('Module/') && !f.startsWith('modules/'))) console.log(' ', f);
