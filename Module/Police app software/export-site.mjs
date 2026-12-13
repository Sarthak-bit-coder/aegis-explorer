// Copies this app, and only the files it uses, into a folder that builds on its own, for the app's separate repo.
//   node "Module/Police app software/export-site.mjs" ../aegis-field-approval
// This repo stays the source: change the app here, then run this again. Nothing in the target is deleted.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = dirname(fileURLToPath(import.meta.url)), root = resolve(app, '../..'), out = process.argv[2] && resolve(process.argv[2]);
if (!out || !relative(root, out).startsWith('..')) throw new Error('Give a target folder outside this repo.');
const inRoot = (d) => readdirSync(join(root, d)).map((f) => join(root, d, f));
const REF = /(?:from\s*|import\s*\(?\s*|@import\s*|src=|href=|readFileSync\(new URL\()["']([^"'?#]+)/g;
const todo = [...inRoot('Module/Police app software'), ...inRoot('Module/Police app software/server'), ...inRoot('Module/Police app software/enter'), ...inRoot('modules').filter((f) => f.endsWith('.json')), join(root, 'public/fonts/InterVariable.woff2'),
  ...['api/second-opinion.js', 'api/drone-lookup.js', 'docs/PHONE-AND-DRONE-LINKS.md', 'vite.officer.config.js', 'playwright.app.config.js', 'vercel.json', 'LICENSE', '.gitignore', 'tests/officer.test.js', 'tests/field.test.js', 'tests/fleet.test.js', 'tests/audit.test.js', 'tests/private.test.js', 'tests/upload-bot.test.js'].map((f) => join(root, f))];
const done = new Set();
while (todo.length) {
  const f = todo.pop();
  if (done.has(f) || !existsSync(f)) continue;
  done.add(f);
  if (!/\.(m?js|html|css)$/.test(f)) continue;
  for (const [, ref] of readFileSync(f, 'utf8').matchAll(REF)) if (ref.startsWith('.') && !/\/(index|aegis|explore)\.html$/.test(ref.replace('./', ''))) todo.push(resolve(dirname(f), ref));
}
const list = [...done].filter((f) => !f.endsWith('playwright.app.config.js') && !f.endsWith('export-site.mjs') && !statSync(f).isDirectory());
for (const f of list) { const to = join(out, relative(root, f)); mkdirSync(dirname(to), { recursive: true }); cpSync(f, to); }

const own = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const save = (f, s) => writeFileSync(join(out, f), s);
save('package.json', `${JSON.stringify({ name: 'aegis-field-approval', version: '1.0.0', private: true, type: 'module', license: 'MIT',
  scripts: { dev: 'vite -c vite.officer.config.js --mode demo', build: 'vite build -c vite.officer.config.js', demo: 'vite build -c vite.officer.config.js --mode demo && vite preview -c vite.officer.config.js --mode demo', test: 'node --test tests/*.test.js' },
  dependencies: { '@vercel/blob': '^2.9.0', '@vercel/functions': '^4.0.0' }, devDependencies: { vite: own.devDependencies.vite, 'pdfjs-dist': own.dependencies['pdfjs-dist'] } }, null, 2)}\n`);
const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
// The officer app can talk to a relay on the same computer; the public site's rules do not allow that.
for (const h of vercel.headers[0].headers) if (h.key === 'Content-Security-Policy') h.value = h.value.replace("connect-src 'self'", "connect-src 'self' http://localhost:8787 http://127.0.0.1:8787");
save('vercel.json', `${JSON.stringify({ buildCommand: 'npm run build', outputDirectory: 'dist-officer', framework: null, proxy: { entrypoint: 'gate.js' }, ...vercel }, null, 2)}\n`);
save('gate.js', `// Runs on the server before every request, page or file. Signed-out visitors get the sign-in page and nothing else.
import { next } from '@vercel/functions';
import { hosted } from './Module/Police app software/server/hosted.js';

export default async function gate(request) {
  try { return await hosted().gate(request) ?? next(); } catch (e) { console.error(e); return new Response('Sign-in is not working right now.', { status: 503 }); } // any fault keeps the site shut
}
`);
save('api/account.js', `// Sign-in, invitations and the admin's list of people.
import { hosted } from '../Module/Police app software/server/hosted.js';

const answer = (request) => hosted().account(request);
export const GET = answer, POST = answer;
`);
save('api/bot.js', `// The officer app's side of the Telegram bot: link a chat, and fetch the drones it made.
import { bot } from '../Module/Police app software/server/hosted.js';

const answer = (request) => bot().app(request);
export const GET = answer, POST = answer;
`);
save('api/telegram.js', `// Telegram calls this. The bot checks Telegram's secret header first.
import { bot } from '../Module/Police app software/server/hosted.js';

export const POST = (request) => bot().webhook(request);
`);
save('README.md', `# Aegis Field Approval

The officer's website for Aegis, a student design for a drone dock that loads the right emergency module. An officer reads the call, sees which module and drone fit, scans the module's tag and approves or rejects the launch.

**This is a demo.** The calls, people and stock are made up, the dock is simulated, and nothing here has flown. In an emergency, call 911.

## Run it
\`\`\`
npm install
npm run demo
npm test
\`\`\`

That is the demo: made-up accounts and no sign-in, for your own computer.

## The private website
The hosted copy is for invited police officers and first responders. \`gate.js\` runs on the server before every page, file and API call, and sends anyone who is not signed in to the sign-in page. The code in this repo is public; the hosted website is not.
- **Getting in.** An admin checks with the agency, then makes an invitation link on the People page. It works once, for 72 hours, and the person picks their own password.
- **Passwords** are stored only as salted scrypt hashes, in a private store. Eight wrong tries lock an account for 15 minutes.
- **Sessions** last 12 hours in a signed cookie that page scripts cannot read, over HTTPS. Blocking a person ends their session within a minute.
- **Not done yet:** a second sign-in step such as a security key, and an agency's own login. A real agency would need both.

To host it: a Vercel project with a private Blob store and a \`SESSION_SECRET\` of 32 random bytes, then \`admin-link.mjs\` in \`Module/Police app software/server\` makes the first admin's link.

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
