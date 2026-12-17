// The financial model behind the Money page. Parts costs come from parts.json; everything in ASSUME is a guess to be tested in interviews.
import data from './parts.json' with { type: 'json' };
import { buyTotals, lineCost } from './totals.js';
import { commonG } from './fleet.js';

const line = (id) => { const b = data.buy.find((x) => x.id === id); if (!b) throw new Error(`no buy line ${id}`); return b.unitCost; };
const PETG_PER_G = line('petg') / 1000, WASTE = 1.3, BENCH_MODULES = 3;

/** Parts for one module, without contents: board, cell, charger, latch servo, one tag and one switch from their packs of ten, LEDs, pins and filament. */
export const moduleParts = () => line('esp32c3') / 3 + line('lipo') + line('tp4056') / 5 + line('boost') / 3 + line('mg90s') / 6 + line('ntag424') / 10 + line('limit-sw') / 10
  + line('led-kit') / BENCH_MODULES + 2 * line('pogo') + commonG * WASTE * PETG_PER_G;
const NOT_DOCK = ['tourniquet', 'scale', 'lipo-bag', 'usb-charger', 'usb-data', 'pouch-bag', 'practice-load'];
export const benchTotal = () => buyTotals(data.buy).must;
export const CAP = 400, CONRAD_FEE = 499; // our parts budget, and the fee per team in the Conrad rules for the Innovation Stage
/** One complete dock: the demo list plus the deferred lines, without two modules, the practice items, the scale and the charging extras. */
export const dockParts = () => benchTotal() + buyTotals(data.buy).later - BENCH_MODULES * moduleParts() - data.buy.filter((b) => NOT_DOCK.includes(b.id)).reduce((s, b) => s + lineCost(b), 0);

export const ASSUME = { docks: 2, modules: 8, dockPrice: 3000, modulePrice: 180, plan: 900, fills: 2, fillCost: 40, fillMarkup: 0.25, dockHours: 12, moduleHours: 1, wage: 30 };

/** City = what the agency pays. Team = what is left after parts, assembly and refill stock, before testing, insurance, certification and pay. */
export function model(a = ASSUME) {
  const n = a.docks * a.modules, fill = a.fillCost * (1 + a.fillMarkup);
  const dockCost = dockParts() + a.dockHours * a.wage, moduleCost = moduleParts() + a.moduleHours * a.wage;
  const kit = a.docks * a.dockPrice + n * a.modulePrice, stock = n * fill, plan = a.docks * a.plan, refills = n * a.fills * fill;
  const yearly = plan + refills, first = kit + stock + yearly;
  return { n, fill, dockCost, moduleCost, kit, stock, plan, refills, yearly, first, threeYears: first + 2 * yearly,
    left: first - a.docks * dockCost - n * moduleCost - n * (1 + a.fills) * a.fillCost };
}
