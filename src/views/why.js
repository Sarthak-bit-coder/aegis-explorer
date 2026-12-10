const POINTS = [
  ['Other docks', 'BRINC\'s Guardian Station already loads payloads by mission type, for its own drone. Docks that take more than one maker\'s drone are mostly for charging or battery swaps. <a href="#prior">See everything we found</a>.'],
  ['One module set, different drones', 'Each drone model gets one cheap printed bracket. The cartridge carries its own battery, chip and passport, so the drone needs no payload port. An agency that flies two makers\' drones can share one set of modules. We are asking agencies how much that matters to them.'],
  ['Two weights for each job', 'A light and a standard version share one shell. When the nearest drone is too light for the full kit, the app offers the light one and says what it leaves out. <a href="#modules">See what fits</a>.'],
  ['Checked before launch', 'The dock verifies each module before launch: weight against that exact drone\'s limit, passport expiry, charge, and that it is seated.'],
  ['Two locks on the drop', 'The latch opens only after a signed one-time approval, and only the dock\'s release pin opens the mount catch.'],
  ['The AI only recommends', 'Plain code, not the AI, decides what the drone can carry. The AI shows its evidence and abstains when it is unsure.'],
];

const LIMITS = [
  'Bench prototype. No flight testing.',
  'Drone limits come from the makers\' spec pages. We have not tested them.',
  'Part prices are estimates.',
  'We searched for similar products, papers and patents ourselves. No professional has done a patent search.',
  'Printable parts are test geometry made from code, in millimetres: not editable CAD, and never printed.',
  'Bought-part sizes (servos, bearing, load cell, boards) are typical or guessed values, not measured. The Parts page says which.',
  'The slicer accepts every file (Anycubic Slicer Next 2.0.0.7), but no print has confirmed a clearance, hole size or weight. Print the Wave 0 plate first.',
  'The standard flotation module is too heavy for both drones. Light bleed control and light communications are slightly too heavy for the Matrice 4TD.',
];

export function mount(root) {
  root.innerHTML = `
    <div class="view-head"><h1>Why Aegis</h1>
      <p class="lead">How Aegis differs from BRINC and from drone-agnostic docks, and what we have not proven yet.</p></div>
    <div class="why">
      <div class="why-list">${POINTS.map(([h, p]) => `<section class="why-item"><h2>${h}</h2><p>${p}</p></section>`).join('')}</div>
      <aside class="card limits" aria-labelledby="limits-h">
        <h2 id="limits-h">Limits</h2>
        <ul>${LIMITS.map((l) => `<li>${l}</li>`).join('')}</ul>
      </aside>
    </div>`;
}
