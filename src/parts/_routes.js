import { layout } from './_dock.js';
import { PSU_SPOT } from './psu.js';

// 3D cable routes for the dock harness, keyed by the link ids in src/data/wiring.js. Each route is a list of wires:
// { mat, r, pts } in world coordinates (mm). Simplified paths between the places the CAD puts each part (cad/).

const shift = (pts, [dx, dy, dz]) => pts.map(([x, y, z]) => [x + dx, y + dy, z + dz]);
/** A bundle of wires that follow the same path, side by side. */
const bundle = (pts, mats, r = 1.1, step = [0, 0, 2.6]) =>
  mats.map((mat, i) => ({ mat, r, pts: shift(pts, step.map((s) => s * (i - (mats.length - 1) / 2))) }));

const ESP = [196, 34, -42], LIFT_DRV = [230, 38, -30], TURN_DRV = [230, 38, -58], JACK = [209, 30, 80], BUCK_IN = [222, 34, 40], BUCK_OUT = [200, 34, 40];

export function routes(P) {
  const L = layout(P), b = L.baseTop + 4, under = L.deckBottom - 5, edge = P.deck.w / 2 + 4;
  const logic = ['wireRed', 'wireBlack', 'wireBlue', 'white'];
  return {
    w10: [{ mat: 'rubber', r: 2.4, pts: [[PSU_SPOT[0] - 54, 15, 80], [290, 10, 84], [262, 26, 82], [238, 32, 80], JACK] }],
    w1: bundle([JACK, [236, 34, 66], [246, 32, 10], [242, 36, -20], LIFT_DRV, [236, 38, -44], TURN_DRV], ['wireRed', 'wireBlack'], 1.4, [2.8, 0, 0]),
    w2: bundle([[JACK[0], 33, 74], [218, 36, 58], BUCK_IN], ['wireRed', 'wireBlack'], 1.2, [2.6, 0, 0]),
    w3: bundle([BUCK_OUT, [186, 36, 26], [182, 38, 0], [188, 40, -20], ESP], ['wireOrange', 'wireBlack'], 1.1, [2.4, 0, 0]),
    w4: bundle([ESP, [206, 46, -44], [218, 46, -42], LIFT_DRV], ['wireBlue', 'wireBlue', 'wireBlue', 'wireBlue', 'white'], 0.7, [0, 0, 1.8]),
    w5: [{ mat: 'rubber', r: 2.2, pts: [LIFT_DRV, [206, 40, -8], [176, 26, -10], [150, 30, -6], [132, 36, 0]] }],
    w6: [{ mat: 'rubber', r: 2.2, pts: [TURN_DRV, [214, 34, -92], [170, 26, -150], [20, 26, -190], [-100, 26, -198], [-137, 40, -110], [-137, 100, -82], [-137, 142, -22]] }],
    w7: bundle([ESP, [176, 28, -100], [170, 26, -150], [186, 60, -186], [186, under - 20, -186], [100, under, -190], [-40, under, -150], [-70, under, -60], [-52, 352, 0], [-46, 340, 8]], ['wireGreen', 'white', 'wireRed', 'wireBlack'], 0.6, [0, 0, 1.4]),
    // The load cell moves with the lift, so its cable hangs in a loop.
    w8: bundle([ESP, [176, 28, -56], [152, 26, -60], [140, 60, -62], [134, 110, -50], [112, 130, -30], [77, 157, 0]], ['wireBlue', 'white', 'wireRed', 'wireBlack'], 0.6, [0, 0, 1.4]),
    w9: [
      ...bundle([ESP, [174, 26, -66], [152, 26, -62], [110, 26, -56], [92, 50, -46], [89, 68, -43]], ['wireBlue', 'wireBlack'], 0.6, [1.4, 0, 0]),
      ...bundle([ESP, [174, 26, -70], [152, 26, -66], [148, 120, -70], [146, 300, -68], [112, 322, -56], [89, 320, -43]], ['wireBlue', 'wireBlack'], 0.6, [1.4, 0, 0]),
    ],
    w11: bundle([ESP, [178, 26, -110], [170, 26, -150], [edge, 60, -160], [edge, 380, -160], [edge, L.deckTop + 3, -160], [150, L.deckTop + 3, -176], [40, L.deckTop + 3, -150], [0, 400, -122], [-16, 450, -112], [-16, 474, -94]], ['wireYellow', 'wireOrange', 'wireBlack'], 0.7, [0, 0, 1.6]),
    w12: bundle([BUCK_OUT, [176, 27, 56], [152, 26, 60], [120, 26, 150], [20, 26, 190], [-60, 30, 150], [-90, 80, 104], [-104, 140, 92], [-120, 159, 60], [-137, 160, 20]], ['wireOrange', 'wireBlack'], 1.1, [0, 0, 2.4]),
  };
}

// Wires inside a module (module coordinates). c2 and c4 are drawn here too: the CAD models have no wires.
export function cartRoutes() {
  const red = (pts, r = 0.5) => ({ mat: 'wireRed', r, pts }), black = (pts, r = 0.5) => ({ mat: 'wireBlack', r, pts }), blue = (pts, r = 0.45) => ({ mat: 'wireBlue', r, pts });
  return {
    c1: [red([[60, -25, -12], [52, -20, -16], [42, -22, -14]]), black([[60, -25, 12], [54, -18, 4], [46, -19, -12], [42, -22, -19]])],
    c2: [red([[28, -22, 4], [30, -18, -2], [30, -20, -9]]), black([[25, -22, 4], [24, -18, -2], [24, -20, -9]])],
    c3: bundle([[15, -21, -16], [4, -14, -18], [-16, -14, -18], [-29, -22, -18]], ['wireRed', 'wireBlack'], 0.5, [0, 0, 1.4]),
    c4: bundle([[-30, -22, -13], [-26, -14, -10], [-24, -10, -4]], ['wireYellow', 'wireRed', 'wireBlack'], 0.45, [1.2, 0, 0]),
    c5: [blue([[-46, -22, -12], [-52, -6, 4], [-60, 12, 11]]), blue([[-48, -22, -14], [-56, -4, -8], [-60, 12, -11]])],
    c6: bundle([[-39, -21, 16], [-40, -12, 6], [-38, -22, -10]], ['wireBlue', 'wireBlack'], 0.45, [1.2, 0, 0]),
  };
}
