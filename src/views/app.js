import { head, section, picture, flow, ext } from '../ui/page.js';
import { LINKS } from '../data/links.js';

const STEPS = [
  ['A call comes in', 'The app reads the words of the call and suggests a module. It shows which words it used. If it is unsure, it says so and picks nothing.'],
  ['Plain rules check the pair', 'Code, not AI, checks weight, expiry, charge and seating for each drone and module. A module that is too heavy is always blocked.'],
  ['It explains the choice', 'The app compares the drones: which one gets there sooner, which can stay longer, and which brings the fuller kit.'],
  ['An officer decides', 'One named person approves one module, on one drone, for one incident. The approval is signed, runs out and works once.'],
  ['The module checks too', 'The cartridge is designed to check the signature itself and run its own timer. Losing the link never opens the latch.'],
];
const PAGES = [
  ['index', 'Approve a drop', 'Type an incident, see the suggestion and its evidence, then sign.'],
  ['fleet', 'Fleet readiness', 'Every module on every drone, what is expiring, and which drone to send.'],
  ['build', 'Build a module', 'Paste a module file and see what to fix and which drones can carry it.'],
];

export function mount(root) {
  root.innerHTML = `${head('The officer app', 'The app suggests, plain rules check, and a person decides.')}
    <div class="notice-line" data-officer><p><b>This is our officer app. It does not open from this website.</b></p>
      <p><b>Police and first responders:</b> ${LINKS.officerSite ? `go to <b>${LINKS.officerSite}</b>. You need an approved account to get in.` : 'it is moving to its own private website, and you will need an approved account to get in. The address will be here when it is ready.'}</p>
      <p><b>Everyone else:</b> you can read its code on GitHub, at ${ext(LINKS.officerRepo, LINKS.officerRepo.replace('https://', ''))}.</p></div>
    <h2 class="section-title">What it looks like</h2>
    <div class="app-links">${PAGES.map(([p, h, t]) => `<div class="app-link"><span class="app-shot">${picture(`app-${p}`, `Screen of the ${h} page`, 1280, 800)}</span><strong>${h}</strong><span>${t}</span></div>`).join('')}</div>
    ${section('From call to release', flow(STEPS))}
    ${section('What is real and what is not', `<div class="prose"><p>The checks, the signed approvals and the tamper-evident log are working code with tests. The dock firmware for the same rules compiles for the ESP32 board, but it has not run on real hardware.</p>
      <p>The calls, modules, officers and agencies are made up. The app is not connected to a dispatch system, a drone or a real dock. Do not use it in an emergency.</p></div>`)}
    <p style="margin-top:20px"><a class="btn" href="#practice">Try the short practice run instead</a></p>`;
}
