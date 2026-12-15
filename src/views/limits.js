import { head, section, table } from '../ui/page.js';

const LIMITS = [
  ['It has never flown', 'No drone has lifted a module. Nothing has been dropped from the air.', 'Indoor drops with dummies first. Then a maker\'s view on the mount, a certified pilot and an agency\'s approval'],
  ['No part has been weighed', 'Masses are slicer figures and estimates. A few grams decide whether some modules fit.', 'Print one module and weigh every piece. Put the real numbers in'],
  ['The officer ID is typed in', 'Anyone at the keyboard could type another person\'s ID. The log records it but cannot prove it.', 'Agency sign-in, described below'],
  ['The tag can be copied', 'The NTAG 424 DNA tag signs each read, so a copied plain tag is not enough. No real tag has been read yet, and the dock has not been tried with one.', 'Buy tags, make the dock read the one bought, then try a good, a copied and a blank one'],
  ['The latch and scale are untested', 'The release rules run in software. No latch has opened on a signed approval.', 'Bench runs: 30 or more bad modules, forged and reused approvals'],
  ['The suggestion is often silent', 'On 80 practice calls, the keyword rules and the small AI were right on 53, left 27 to the officer and named a wrong module on none. The calls are made up.', 'Ask dispatchers to write calls we have never seen'],
  ['It is not weatherproof', 'The bench dock is wood and printed plastic. Heat, cold and rain would harm medicine and batteries.', 'Out of scope for the bench version. A real station needs a sealed, heated box'],
  ['We are not lawyers or doctors', 'Nobody has done a professional patent search. No medical director has reviewed the kits.', 'Ask both before anything real goes in a pouch'],
];
const ROAD = [
  ['Now', 'Finish the bench design', 'The site, the app and the dock rules run on made-up calls. Every printable part passes a slicer.'],
  ['Next', 'Print, weigh, correct', 'One module first. If it is over weight, the fit table changes and we say so.'],
  ['Then', 'Make it refuse and release', 'Real tags, real scale, real latch. We publish every pass and every failure.'],
  ['After that', 'Drop it indoors', 'Dummy contents, 1 to 5 metres, nobody below.'],
  ['Later', 'Work with an agency', 'Agency sign-in, a medical director, a drone maker, and a pilot who may say no.'],
];
export function mount(root) {
  root.innerHTML = `${head('Limits and roadmap', 'What Aegis cannot claim yet, and what would let us claim it.')}
    ${section('What is not proven', table(['Limit', 'What that means', 'What would settle it'], LIMITS, 'Limits and how to settle them'))}
    ${section('How a real agency would sign in', `<div class="prose"><p>Today an officer types an ID. A real version should never do that. It would use the agency's own login:</p></div><ol class="flow">
      <li><h3>Sign in once</h3><p>The officer uses the agency's normal account and a second step, such as a security key. Aegis never sees the password.</p></li>
      <li><h3>Check the role</h3><p>The agency decides who may approve a drop. Removing someone there removes them here.</p></li>
      <li><h3>Sign the approval</h3><p>The approval carries the proven identity, one module, one drone and a short time limit.</p></li>
      <li><h3>Keep the record</h3><p>The log goes to a copy the officer cannot edit.</p></li></ol>
      <p class="small muted">This is a plan. None of it is built, and an agency's own security rules would come first.</p>`)}
    ${section('Roadmap', `<ol class="flow">${ROAD.map(([t, h, p]) => `<li><h3>${t}: ${h.charAt(0).toLowerCase() + h.slice(1)}</h3><p>${p}</p></li>`).join('')}</ol><p class="small muted">No dates, because each step depends on what the one before it shows. <a href="#safety">See what can fail and what stops it</a>.</p>`)}`;
}
