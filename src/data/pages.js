import { LINKS } from './links.js';

// Every explorer page, in reading order. The Aegis top bar, the Aegis homepage and the explorer's router all read this list.
// Overview has no menu entry: the Aegis homepage took its place. Its address still works, for old links.
export const PAGES = [
  ['Explore', [['overview', 'Overview', 'What it is, in 2 minutes'], ['dock', 'Dock', 'Pull the bench dock apart'], ['drone', 'Drone', 'Skydio X10 and our mount'],
    ['cartridge', 'Cartridge', 'Inside one smart cartridge'], ['modules', 'Modules', 'Light and standard, and what fits'], ['swap', 'Swap', 'Eight steps from landing to ready']]],
  ['Build', [['parts', 'Parts', 'Every buy line and printed part'], ['print', 'Print', 'Print files, cutting files and build order'], ['wiring', 'Wiring', 'Every connection, pin by pin'], ['engineering', 'Engineering', 'Weight, balance and drop tests']]],
  ['Use', [['app', 'Officer app', 'Suggest, check, approve'], ['practice', 'Practice run', 'Approve a drop, try a forged token'], ['safety', 'Safety', 'What fails, and what stops it']]],
  ['The case', [['why', 'Why Aegis', 'How it differs, and its limits'], ['prior', 'What exists', 'Next to BRINC and Motorola'], ['limits', 'Limits and roadmap', 'Not proven yet, and next steps'],
    ['open', 'Open source', 'Module Spec, version 1'], ['canvas', 'Lean canvas', 'The business on one page'], ['money', 'Money', 'Costs and a sample city']]],
];
const EXPLORE = './explore.html';
/** A menu is [name, address] or [name, [[address, name, one line, page id]]]. */
export const aegisMenu = (base) => PAGES.map(([g, list]) => [g, list.filter(([id]) => id !== 'overview').map(([id, label, blurb]) => [`${base}#${id}`, label, blurb, id])]);
export const COMPANY_MENU = [
  ['Aegis', './aegis.html'],
  ['Officer app', [[LINKS.officerApp, 'Open the police app', 'For officers on duty'], [LINKS.officerPreview, 'See how it works', 'A practice call, no sign-in'], [`${EXPLORE}#app`, 'About the app', 'Suggest, check, approve']]],
  ['GitHub', [[LINKS.siteRepo, 'Website code', 'This site and the 3D models'], [LINKS.modulesRepo, 'Open modules', 'Module Spec and example parts']]],
  ['Open source', `${EXPLORE}#open`],
  ['About us', './index.html#about'],
  ['Our team', './index.html#team'],
];
