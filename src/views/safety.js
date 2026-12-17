import { head, section, table, ext } from '../ui/page.js';

const FAIL = [
  ['Cartridge is too heavy', 'The dock weighs it and compares it with this drone\'s limit', 'Refused. No setting can change this'],
  ['Medicine has expired', 'Date on the passport', 'Refused, or a logged warning if the agency chose that'],
  ['Battery is low', 'Charge read at the dock', 'Refused, or a logged warning down to a floor'],
  ['Cartridge is not seated', 'Seat switch', 'Refused'],
  ['Copied tag', 'The NTAG 424 DNA tag signs each read, so a copied plain tag is not enough. The signed approval is still the real lock', 'A copy is not spotted yet. Nothing releases without an approval'],
  ['Fake or reused approval', 'Signature, expiry time and one-time number', 'Refused by the dock and again by the cartridge'],
  ['Link lost in flight', 'The cartridge runs its own release timer', 'Latch stays shut when the time runs out'],
  ['Cartridge power fails', 'The latch is closed by default', 'Latch stays shut'],
  ['Wrong module suggested', 'The app shows its evidence and a person decides', 'The officer rejects it or picks another'],
];
const ecfr = (n) => ext(`https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-107/subpart-B/section-107.${n}`, `14 CFR 107.${n}`);
const box = (h, ...ps) => section(h, `<div class="prose">${ps.map((p) => `<p>${p}</p>`).join('')}</div>`);

export function mount(root) {
  root.innerHTML = `${head('Safety', 'What could go wrong, what stops it, and what we will not do at all.')}
    ${section('When something fails', `<p>When in doubt, the latch stays shut. A drop that does not happen can be tried again.</p>${table(['What goes wrong', 'What catches it', 'What happens'], FAIL, 'Failure modes and responses')}<p class="small muted">This is the designed behaviour. The rules are tested in software. The latch, scale, tag and timer have not been tested on real parts.</p>`)}
    <div class="two">
      ${box('Falling things hurt', 'A cartridge dropped from 10 m would land at about 14 m/s. That can injure someone. Real use would need a low, slow release, a clear area, and an officer who can see it.', 'Our tests use dummy contents, indoors. Nobody stands below.')}
      ${box('Batteries', 'Each cartridge has one small 400 mAh lithium cell. We charge it slowly, on a surface that cannot burn, with someone watching. A cell that is dented, swollen or has been in a hard drop is retired.')}
      ${box('Keys and approvals', 'In the bench design the signing key stays on the dock side, away from the public code. The demo app on this site makes its own throwaway key in your browser.', 'Every approval and refusal goes in a log where each entry is chained to the one before, so an edit shows. Removing the newest entries would not show, so the dock side needs its own copy.')}
      ${box('Flight rules', `This project does not fly. In the US, dropping anything from a small drone must not create an undue hazard (${ecfr(23)}), and hazardous material is not allowed (${ecfr(36)}). Public agencies may fly under their own FAA authorization.`, 'Before any flight we would need the drone maker\'s view on the mount, a certified pilot and the agency\'s approval.')}
    </div>
    ${section('Emergency drop (simulated)', `<div class="prose"><p>The design lets only the payload pouch fall, on a small parachute with a foam pad. The module stays on the drone. The latch opens only inside a one-time, person-approved window. <b>Simulated: nothing is built or tested</b>, and every number in the note is an estimate. It would never be done over people. First tests would use sand in a bag, never medicine, over a cleared field. ${ext('https://github.com/Sarthak-bit-coder/aegis-explorer/blob/master/cad/DROP-AND-ATTACH.md', 'Read the drop and attach note')}.</p></div>`)}
    ${box('What Aegis will not carry', 'No weapons, irritants, restraints or anything meant to hurt a person, and no surveillance payloads. The open spec forbids them. Real medicine needs a medical director. Our bench modules hold printed dummies and trainers.')}`;
}
