import { head, section, table, ext, REPO } from '../ui/page.js';

const STATION = ext('https://brincdrones.com/guardian-station/', 'BRINC Guardian Station');
const ASSIST = ext('https://www.motorolasolutions.com/newsroom/press-releases/brinc-unveils-guardian-drone-as-first-responder.html', 'Motorola Assist, with BRINC');
// "Not mentioned" means the linked page does not say. It does not mean the product lacks it.
const COMPARE = [
  ['Can you use it today?', 'No. Bench design, never flown', 'Yes, it is sold to agencies', 'Announced as a planned link to BRINC drones'],
  ['Checks a module\'s passport before launch', 'Yes, by design: expiry, charge, seating and weight, against the exact drone', 'Not mentioned. It does keep medical stock climate-controlled', 'Not mentioned'],
  ['Ties the release to a one-time approval', 'Yes, by design: one person, one module, one drone, a short time window, checked again by the module', 'Not mentioned', 'Not mentioned'],
  ['Swaps payloads by itself', 'Yes, by design. Five slots', 'Yes. Up to 20 payloads, loaded by mission type or chosen in preflight', 'No'],
  ['Reads the 911 call', 'Yes, on made-up calls. It shows the words it used and often says nothing', 'Takes call information from dispatch', 'Yes. It flags words that suggest sending a drone'],
  ['Works with other makers\' drones', 'Meant to, with a printed bracket for each drone. Untested', 'Built for the Guardian drone. Its SkyCradle connector is described as open source', 'Works inside Motorola\'s command software'],
  ['Swaps drone batteries', 'No', 'Yes', 'No'],
  ['Weather', 'Indoors only', 'Built for outdoors', 'Software'],
];
const ROWS = [
  [ext('https://dronecode.org/announcing-the-pixhawk-payload-bus-open-standard/', 'Pixhawk Payload Bus, DS-014'), 'An open standard for connecting payloads: mount, electronics and messages, mainly for cameras', 'Whether the module is ready, and who approved its release'],
  [ext('https://standards.ieee.org/ieee/1937.1/7456/', 'IEEE 1937.1'), 'A published standard for mechanical, electrical and data interfaces of drone payloads', 'The same. Our spec can sit on top of a standard mount'],
  [ext('https://www.hstoday.us/subject-matter-areas/unmanned-vehicles/behind-the-scenes-in-the-effort-to-standardize-drone-payload-delivery-for-public-safety/', 'DRONERESPONDERS Payload Working Group'), 'Public safety agencies and makers working on shared payload delivery practice and test methods, starting with flotation', 'We should learn from them and use their test methods'],
  [ext('https://brincdrones.com/guardian-station/', 'BRINC Guardian Station'), 'Stores up to 20 payloads and loads one by mission type. Its connector is described as open source', 'A passport check on each module, and a release tied to one approval'],
  [ext('https://www.motorolasolutions.com/newsroom/press-releases/brinc-unveils-guardian-drone-as-first-responder.html', 'Motorola with BRINC'), 'Flags words in a 911 call that suggest sending a drone', 'We show which words were used, and the suggestion can never approve a drop'],
  [ext('https://www.skydio.com/blog/bvlos-introducing-multi-drone-operations', 'Skydio'), 'One pilot runs several drones', 'Matching the module version to the drone, not just the drone to the call'],
  [ext('https://www.flocksafety.com/products/flock-aerodome', 'Flock Aerodome'), 'A drone-as-first-responder service with docks', 'Aegis is about what the drone carries'],
  [ext('https://advexure.com/products/hextronics-universal', 'Hextronics Universal'), 'One dock that takes drones from more than one maker', 'Swapping and checking emergency modules'],
  [ext('https://www.unmannedsystemstechnology.com/2026/05/modular-drone-payload-platform-launches-for-uk-defence-public-safety/', 'Tundra'), 'Modular payload platform for defence and public safety', 'Expiry, charge and approval checks tied to each module'],
  [`${ext('https://ac.devcom.army.mil/picatinny-clik/', 'Picatinny CLIK')} and ${ext('https://github.com/DEVCOM-Armaments-Center/sUPI_V3.X', 'sUPI')}`, 'Open US Army standards for attaching military payloads', 'A civilian standard: medical stock, agency rules, no weapons'],
  [ext('https://dronecode.org/kicking-off-the-new-mavlink-military-working-group-in-washington-d-c/', 'MAVLink-M'), 'Draft messages for controlling payloads', 'What has to be true before the drone leaves the dock'],
  [ext('https://zenodo.org/records/22833431', 'Latch paper, September 2026'), 'A software model of approval before release. Marked patent pending', 'The closest idea to our approval. We tie it to the passport and have the cartridge check it'],
  [ext('https://www.tdcommons.org/cgi/viewcontent.cgi?article=14446&context=dpubs_series', 'Release authorization disclosure'), 'A public write-up of authorizing a drone release', 'We treat this step as known and do not claim it'],
  [ext('https://patents.google.com/patent/US12354488', 'US patent 12,354,488'), 'A Volatus drone patent that came up in our search', 'Listed so a patent attorney can compare its claims with ours'],
];

export function mount(root) {
  root.innerHTML = `${head('What already exists', 'Other people swap payloads, dock drones and authorize drops. Here is who, and the part we think is ours.')}
    ${section('Aegis next to the two closest products', `<div class="prose"><p>BRINC already loads the right payload by itself, and Motorola already flags words in a 911 call. We overlap with both. Our two ideas are the module's passport and a release tied to one approval.</p></div>${table(['Question', 'Aegis', STATION, ASSIST], COMPARE, 'Aegis compared with BRINC Guardian Station and Motorola Assist')}<p class="small muted">From the makers' own pages, read on 9 December 2026. "Not mentioned" means the page does not say. The product may still do it. "By design" means it runs in our software and has not been tested on real parts.</p>`)}
    ${section('The part we think is new', `<div class="prose big"><p>The dock checks each emergency module's passport against the exact drone it is about to fly on. One person's one-time approval is tied to that module, and the module checks the approval itself.</p></div>
      <div class="prose"><p>That lets one set of modules serve drones from different makers. When a drone is too light for the full kit, the system offers the light one and says what is left out.</p></div>`)}
    ${section('Closest work we found', table(['Who', 'What they do', 'Where Aegis differs'], ROWS, 'Existing products and publications'))}
    ${section('How sure are we?', `<div class="prose"><p>We searched product pages, news, standards and public patent listings in December 2026 and did not find this combination. That is a search result, not proof. No professional has done a patent search, and we do not say Aegis is patentable or the first.</p><p>If you know of something closer, please ${ext(`${REPO}/issues`, 'open an issue')} and we will add it.</p></div>`)}`;
}
