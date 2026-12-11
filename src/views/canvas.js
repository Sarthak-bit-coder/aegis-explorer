import data from '../data/parts.json';
import { buyTotals } from '../data/totals.js';
import { head } from '../ui/page.js';

export function mount(root) {
  const must = Math.round(buyTotals(data.buy).must), cost = `$${must}`, over = must - 400;
  const BOX = [
    ['problem', 'Problem', ['A drone can arrive first with a camera and nothing that helps', 'Attachments are often tied to one maker\'s drones', 'A kit\'s expiry, charge and weight can go unchecked at launch'], 'Our assumptions. Two interviews planned'],
    ['solution', 'Solution', ['A dock that swaps in the right emergency module', 'A passport check against the exact drone', 'One module, with a light or a standard kit for each job']],
    ['metrics', 'Key numbers', ['Bad modules refused, out of 30 or more bench cycles', 'Seconds to swap a module, against doing it by hand', 'Outside people who build a module from the open spec'], 'Nothing measured yet'],
    ['value', 'Unique value', ['<b>One set of checked emergency modules for a mixed drone fleet</b>', 'Nothing drops unless the module passes and a named person approves it once']],
    ['edge', 'Hard to copy', ['The passport and the approval are tied together, and the module checks them itself', 'An open spec that other builders can add to']],
    ['channels', 'How we reach them', ['Police drone teams near us, starting with a station visit', 'GitHub and the open spec', 'Conrad Challenge']],
    ['segments', 'Customers', ['First: police drone teams that fly more than one maker\'s drone', 'Later: fire, search and rescue, campus safety', 'The agency pays. The person helped is the user']],
    ['cost', 'Costs', [`${cost} of must-have parts for the flight demo, at checked or estimated prices`, `${over > 0 ? `$${over} over` : 'Under'} the $400 we planned for parts, before tax and shipping. The $499 Conrad fee is separate`, 'Later: testing, insurance and certification, not priced yet']],
    ['revenue', 'Income', ['Dock and module kits sold to agencies', 'Yearly refills, checks and fleet software', 'The spec stays free'], 'Prices are guesses. <a href="#money">See the model</a>'],
  ];
  root.innerHTML = `${head('Lean canvas', 'The business on one page. Lines marked as assumptions still need a real agency to confirm or correct them.')}
    <div class="canvas">${BOX.map(([k, h, xs, note]) => `<section class="cv cv-${k}"><h2>${h}</h2><ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>${note ? `<p class="small muted">${note}</p>` : ''}</section>`).join('')}</div>
    <div class="row cv-actions"><button type="button" data-print>Print this page</button></div>
    <p class="small muted">Updated December 2026 for the two-drone, light-and-standard concept.</p>`;
  root.querySelector('[data-print]').addEventListener('click', () => window.print());
}
