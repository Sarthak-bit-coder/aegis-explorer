import prints from '../data/prints.json';
import data from '../data/parts.json';
import { gramsByMaterial } from '../data/totals.js';
import { fileUrl, zipUrl } from '../models/downloads.js';
import { P } from '../params.js';
import { head, section, table } from '../ui/page.js';

const meshScene = Object.fromEntries(data.meshes.map((m) => [m.id, m.scene]));
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const hours = (t) => { const [, h = 0, m = 0] = t.match(/(?:(\d+)h )?(?:(\d+)m)?/); return +h + m / 60; };
const MEASURE = [
  ['Lift motor', '42 × 42 × 40 mm, 300 mm screw, nut flange 22 mm wide with four holes on a 16 mm circle', 'Lift motor bracket, lead nut bracket'],
  ['Bearing block', '34 × 30 × 22 mm, hole centre 11 mm from the flat face, four holes 24 × 18 mm apart', 'Lift carriage'],
  ['Load cell', '80 × 12.7 × 12.7 mm, holes 15 mm apart at each end', 'Lift carriage, lift platform'],
  ['Turntable', '152 mm square, 8 mm thick, holes near 121 mm apart', 'Carousel stand, carousel hub'],
];
const CUT = [
  ['base-600x420.dxf', 'Base, 600 × 420 mm', '3/4 in plywood'], ['deck-420x420.dxf', 'Deck, 420 × 420 mm with a 90 × 150 mm opening', '1/4 in plywood'],
  ['hole-table.csv', 'Every hole in both boards, measured from the left and front edges', 'For drilling by hand'],
];
const get = (f, label, name) => `<a class="link-btn" href="${fileUrl(f)}" download aria-label="Download ${name}">${label}</a>`;

export function mount(root) {
  const g = gramsByMaterial(prints), pieces = prints.reduce((n, p) => n + p.qty, 0), time = prints.reduce((n, p) => n + p.qty * hours(p.time), 0);
  const strong = prints.filter((p) => p.strong).map((p) => p.name.toLowerCase());
  root.innerHTML = `${head('Print', `Every printed part, ready for the ${P.bed.name}. The files are already turned the right way up. The slicer accepts them all, but nobody has printed one yet.`)}
    <p class="ledger"><span><b>${prints.length}</b> different parts</span><span><b>${pieces}</b> pieces</span><span><b>${fmt(g.PLA)} g</b> PLA</span><span><b>${fmt(g.PETG)} g</b> PETG</span><span><b>about ${fmt(time)} hours</b> of printing</span></p>
    <p><a class="btn primary" href="${zipUrl}" download>Download every file (.zip)</a></p>
    ${section('Before you print everything', `<ol class="prose"><li>Print the test piece in PETG, about 29 g and 1 h 20 min: ${get('tolerance-test-plate.stl', 'Plate', 'the test plate STL')} ${get('tolerance-test-tongue.stl', 'Tongue', 'the test tongue STL')}. Each row has three sizes, marked by notches, and number 2 is the size in the CAD. If a screw, insert, nut or tube does not fit number 2, change the hole setting in the slicer and print it again.</li><li>Measure the four bought parts below. If one is a different size, change the CAD first.</li></ol>${table(['Bought part', 'Size the CAD expects', 'Parts that depend on it'], MEASURE, 'Bought parts to measure first')}`)}
    <h2 class="section-title">Parts</h2>
    <p class="muted">Grams and times come from Anycubic Slicer with a 0.4 mm nozzle and 0.20 mm layers. They are estimates. Print these stronger, with 4 walls and 40% infill: ${strong.join(', ')}. Everything else uses the slicer's normal settings.</p>
    <div class="table-wrap"><table><caption class="sr-only">Printed parts</caption>
      <thead><tr><th scope="col">Part</th><th scope="col">Goes in</th><th scope="col" class="num">Pieces</th><th scope="col">Material</th><th scope="col" class="num">g each</th><th scope="col">Time each</th><th scope="col">Size, mm</th><th scope="col" class="num">Build step</th><th scope="col">Settings</th><th scope="col">Files</th></tr></thead>
      <tbody>${prints.map((p) => {
        const mesh = p.meshIds.find((m) => meshScene[m]);
        return `<tr><td>${p.name}${p.optional ? ' <span class="pill">Optional</span>' : ''}</td><td>${p.goesIn}</td><td class="num">${p.qty}</td><td>${p.material}</td><td class="num">${p.grams}</td><td>${p.time.replace(/ \d+s$/, '')}</td><td>${p.size.join(' × ')}</td><td class="num">${p.wave}</td>
          <td>${[p.strong && 'Strong', p.support && 'Tree supports'].filter(Boolean).join(', ') || 'Normal'}</td><td>${get(`${p.file}.stl`, 'STL', `the STL file for ${p.name}`)}${mesh ? ` <a class="link-btn" href="#${meshScene[mesh]}/${mesh}" aria-label="View ${p.name} in 3D">3D</a>` : ''}</td></tr>`;
      }).join('')}</tbody></table></div>
    ${section('Wood and acrylic to cut', `${table(['File', 'What it is', 'Material'], CUT.map(([f, what, mat]) => [get(f, f, f), what, mat]), 'Cutting files')}<p class="small muted">The back panel (1/4 in plywood) and the front window (3 mm acrylic) are plain 380 × 350 mm rectangles. Four posts are 360 mm long, from 3/4 in square dowel.</p>`)}
    ${section('For a drone we have not drawn', '<div class="prose"><p>The universal saddle has four strap positions and four long slots for M4 bolts. Check that the straps miss the drone\'s sensors, vents and battery latch. Ask the maker before you attach anything to a real aircraft.</p></div>')}`;
}
