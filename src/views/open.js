import { DRONES } from '../data/fleet.js';
import { head, section, flow, ext, APP, REPO } from '../ui/page.js';

const doc = (p, t) => ext(`${REPO}/blob/master/${p}`, t);
const least = Math.min(...DRONES.map((d) => d.cartridgeMaxG));

export function mount(root) {
  root.innerHTML = `${head('An open standard for emergency modules', 'Aegis Module Spec, version 1, says what a module must have so any Aegis dock can check it, load it and release it. Anyone can build one.')}
    <div class="row"><a class="btn primary" href="${APP('build')}">Check a module file</a><a class="btn" href="${REPO}" target="_blank" rel="noopener noreferrer">Open the code on GitHub</a></div>
    ${section('Make a module', flow([
    ['Describe it', 'Copy the example file. Name the module, its purpose, the words a caller might use, and its weight.'],
    ['Check it', 'Paste it into the checker. It lists what to fix and which drones can carry it.'],
    ['Keep it light', `Under ${least} g loaded, every drone listed here can carry it. If one weight cannot do the job, offer a light and a standard version.`],
    ['Print and weigh', 'Use the shared shell and rail. Only the pouch insert is yours. The dock compares the scale with the passport.'],
    ['Share it', 'Open a pull request. The tests run the same rules as the dock.'],
  ]))}
    ${section('Add a drone', '<div class="prose"><p>A new drone needs one printed bracket and its published weights. The bracket is a strap-on frame with the standard Aegis rail. Download the blank bracket and the blank payload insert from the <a href="#print">Print tab</a>. Check with the drone maker before you attach anything to a real aircraft.</p></div>')}
    ${section('Why open', `<div class="prose"><p>An agency that flies two makers' drones can end up with two sets of attachments, two sets of spares and two ways to train. We think one shared module would help, and we are going to ask agencies whether they agree.</p>
      <p>The US Army already publishes open payload standards: ${ext('https://ac.devcom.army.mil/picatinny-clik/', 'Picatinny CLIK')} and ${ext('https://github.com/DEVCOM-Armaments-Center/sUPI_V3.X', 'sUPI')}. ${ext('https://dronecode.org/kicking-off-the-new-mavlink-military-working-group-in-washington-d-c/', 'MAVLink-M')} is still a draft. We did not find one for civilian emergency modules.</p></div>`)}
    ${section('Licences and documents', `<ul class="plain"><li>Code: MIT. Hardware: CERN-OHL-P. ${doc('LICENSE', 'Read the licence')}</li><li>${doc('docs/MODULE-SPEC-v1.md', 'Module Spec, version 1')}, a draft for a bench design</li><li>${doc('docs/MODULE-SDK.md', 'Short guide to building a module')}</li><li>${doc('firmware/PROTOCOL.md', 'Messages between the app, the dock and the cartridge')}</li><li>${doc('CONTRIBUTING.md', 'How to contribute')}</li></ul><p class="small muted">Document links open on GitHub and work once the team publishes this version.</p>`)}`;
}
