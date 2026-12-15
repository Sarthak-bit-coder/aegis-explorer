import { DRONES } from '../data/fleet.js';
import { LINKS } from '../data/links.js';
import { head, section, flow, ext, REPO } from '../ui/page.js';

const doc = (p, t) => ext(`${REPO}/blob/master/${p}`, t);
const most = DRONES[0].cartridgeMaxG;

export function mount(root) {
  root.innerHTML = `${head('An open check for emergency modules', 'Aegis Module Spec, version 1, is a layer on top of the mount. It says how a module proves it is ready and how one approval releases it. Anyone can use it.')}
    <div class="row"><a class="btn primary" href="${LINKS.modulesRepo}" target="_blank" rel="noopener noreferrer">Share a module on GitHub</a><a class="btn" href="${REPO}" target="_blank" rel="noopener noreferrer">Open the code on GitHub</a></div>
    ${section('Make a module', flow([
    ['Describe it', 'Copy the example file. Name the module, its purpose, the words a caller might use, and its weight.'],
    ['Check it', 'Open a pull request in the open modules repository. GitHub checks the file and says which limit it breaks.'],
    ['Keep it light', `Stay under ${most} g loaded, the most a Skydio X10 can carry with our mount. If one weight cannot do the job, offer a light and a standard version.`],
    ['Print and weigh', 'Use the shared shell and pouch frame. Only the contents are yours. The dock compares the scale with the passport.'],
    ['Share it', 'Open a pull request. The tests run the same rules as the dock.'],
  ]))}
    ${section('Add a drone', '<div class="prose"><p>A new drone needs one printed saddle and its published weights. The saddle straps to the drone and four screws hold it to the standard Aegis mount. Download the universal saddle from the <a href="#print">Print page</a> and shape it to your drone. Check with the drone maker before you attach anything to a real aircraft.</p></div>')}
    ${section('Why open', `<div class="prose"><p>An agency that flies two makers' drones can end up with two sets of attachments, two sets of spares and two ways to train. We think one shared module would help, and we are going to ask agencies whether they agree.</p>
      <p>Open payload standards already exist, and we do not replace them. ${ext('https://dronecode.org/announcing-the-pixhawk-payload-bus-open-standard/', 'Pixhawk Payload Bus DS-014')} and ${ext('https://standards.ieee.org/ieee/1937.1/7456/', 'IEEE 1937.1')} cover how a payload mounts, gets power and talks to a drone. The ${ext('https://www.hstoday.us/subject-matter-areas/unmanned-vehicles/behind-the-scenes-in-the-effort-to-standardize-drone-payload-delivery-for-public-safety/', 'DRONERESPONDERS Payload Working Group')} brings agencies together on payload delivery. Our spec covers two other things: is this module ready for this drone, and who approved the release? It can sit on top of an existing mount.</p>
      <p>The US Army also publishes open payload standards: ${ext('https://ac.devcom.army.mil/picatinny-clik/', 'Picatinny CLIK')} and ${ext('https://github.com/DEVCOM-Armaments-Center/sUPI_V3.X', 'sUPI')}. ${ext('https://dronecode.org/kicking-off-the-new-mavlink-military-working-group-in-washington-d-c/', 'MAVLink-M')} is still a draft.</p></div>`)}
    ${section('Licences and documents', `<ul class="plain"><li>Code: MIT. Hardware: CERN-OHL-P. ${doc('LICENSE', 'Read the licence')}</li><li>${doc('docs/MODULE-SPEC-v1.md', 'Module Spec, version 1')}, a draft for a bench design</li><li>${doc('docs/MODULE-SDK.md', 'Short guide to building a module')}</li><li>${doc('firmware/PROTOCOL.md', 'Messages between the app, the dock and the cartridge')}</li><li>${doc('CONTRIBUTING.md', 'How to contribute')}</li></ul><p class="small muted">Document links open on GitHub and work once the team publishes this version.</p>`)}`;
}
