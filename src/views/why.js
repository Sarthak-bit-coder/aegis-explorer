const POINTS = [
  ['Other docks', 'BRINC\'s Guardian Station swaps payloads, but for its own drones; we have not verified any cross-maker support. Other drone-agnostic docks are mostly chargers or enclosures.'],
  ['Any drone, one plate', 'Aegis fits a drone through a cheap printed adapter plate per model. Each cartridge carries its own battery, chip and passport, so the drone needs no payload port.'],
  ['Checked before launch', 'The dock verifies each module before launch: mass against the drone\'s limit, passport expiry, charge, and that the pouch is seated.'],
  ['Two locks on the drop', 'The latch opens only after a signed one-time approval, and only the dock\'s release pin opens the mount catch.'],
  ['The AI only recommends', 'Plain code, not the AI, decides what the drone can carry. The AI shows its evidence and abstains when it is unsure.'],
];

const LIMITS = [
  'Bench prototype. No flight testing.',
  'Skydio X10 numbers (385 g attachment limit, Dropper reference 160 x 67 mm and 257 g) are unverified.',
  'Part prices are estimates.',
  'Patents have not been searched.',
  'Printable parts (18 so far) are test geometry made from code, in millimetres: not editable CAD, and never printed. Nine print-list items still have no printable model.',
  'Bought-part sizes (servos, bearing, load cell, boards) are typical or guessed values, not measured. The Parts tab says which.',
  'The slicer accepts every file (Anycubic Slicer Next 2.0.0.7), but no print has confirmed a clearance, hole size or weight. Print the Wave 0 plate first.',
  'The fit report lists open problems: payloads over the 250 g cartridge cap, and model masses that differ from the Print tab. Other dimensions are placeholders until the CAD is done.',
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
