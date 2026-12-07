import { layout } from './_dock.js';
import { TRAY } from './_elec.js';
import { PIN_SPOT } from './release-pin-holder.js';
import { armPivot } from './arm-servos.js';

// 3D cable routes for the dock harness, keyed by the link ids in src/data/wiring.js.
// Each route is a list of wires: { mat, r, pts } in world coordinates (mm). Simplified paths.

const shift = (pts, [dx, dy, dz]) => pts.map(([x, y, z]) => [x + dx, y + dy, z + dz]);
/** A bundle of wires that follow the same path, side by side. */
const bundle = (pts, mats, r = 1.1, step = [0, 0, 2.6]) =>
  mats.map((mat, i) => ({ mat, r, pts: shift(pts, step.map((s) => s * (i - (mats.length - 1) / 2))) }));

export function routes(P) {
  const L = layout(P), b = L.baseTop + 3, x = TRAY.x, post = P.deck.w / 2 - P.deck.post - 2;
  const pi = [x - 12.7, L.baseTop + 21, -60];        // ESP32 controller header row
  const drvIn = [x - 27, L.baseTop + 16, 15], drvPow = [x - 27, L.baseTop + 16, 50];
  const buckIn = [x - 5, L.baseTop + 12, 66], buckOut = [x + 5, L.baseTop + 12, 104];
  const psuOut = [x - 55, L.baseTop + 18, -150];
  const hx = [58, L.discTop - 8, -8];
  const limZ = P.lift.rodSpacing / 2 - 26, limX = L.towerX - 20;
  const [ax, ay, az] = armPivot(P, 1);
  const servoY = ay - 40, dk = L.deckBottom - 6, top = L.deckTop + 6;
  const pin = [PIN_SPOT[0], L.adapterBottom - 8, PIN_SPOT[1] + 12];
  const servo3 = ['wireYellow', 'wireOrange', 'wireBlack'];

  return {
    w1: bundle([psuOut, [x - 47, b, -130], [x - 43, b, 0], [x - 35, b + 4, 50], drvPow], ['wireRed', 'wireBlack'], 1.4, [2.8, 0, 0]),
    w2: bundle([[psuOut[0], psuOut[1], psuOut[2] + 8], [x - 51, b, -120], [x - 49, b, 60], [x - 15, b + 4, 64], buckIn], ['wireRed', 'wireBlack'], 1.2, [2.6, 0, 0]),
    w3: bundle([buckOut, [x + 35, b, 108], [x + 39, b, -40], [x + 35, b + 6, -86], [x - 10, pi[1], -80], [pi[0], pi[1], -78]], ['wireOrange', 'wireBlack'], 1.1, [0, 0, 2.4]),
    w4: bundle([[pi[0], pi[1], -40], [x - 30, b + 6, -20], [x - 32, b + 6, 0], drvIn], ['wireBlue', 'wireBlue', 'wireBlue', 'wireBlue', 'white'], 0.7, [0, 1.6, 0]),
    w5: [{ mat: 'rubber', r: 2.2, pts: [[x - 29, b + 8, 30], [150, b, 30], [L.towerX + 22, b + 2, 26], [L.towerX, L.baseTop + 6, 22]] }],
    w6: [{ mat: 'rubber', r: 2.2, pts: [[x - 29, b + 8, 42], [150, b, 120], [40, b, 200], [-130, b, 200], [-130, b, 60], [L.carouselX, L.baseTop + 28, 22]] }],
    w7: bundle([[pi[0], pi[1], -50], [168, b, -10], [168, b, 150], [post, b + 4, post], [post, dk - 30, post], [140, dk, 140], [-30, dk, 40], [-48, L.deckBottom - 60, 8], [-58, L.deckBottom - 67, 0]], ['wireGreen', 'white', 'wireRed', 'wireBlack'], 0.6, [0, 1.4, 0]),
    w8: bundle([[pi[0], pi[1], -44], [150, b, -30], [80, b, -30], [62, 60, -20], hx], ['wireBlue', 'white', 'wireRed', 'wireBlack'], 0.6, [0, 0, 1.4]),
    w9: [
      ...bundle([[pi[0], pi[1], -36], [150, b, 40], [120, b, 70], [limX + 6, 50, limZ + 12], [limX, 86, limZ + 3]], ['wireBlue', 'wireBlack'], 0.6, [1.4, 0, 0]),
      ...bundle([[120, b, 72], [L.towerX - 10, 90, limZ + 14], [L.towerX - 10, L.seatY - 10, limZ + 14], [limX, L.seatY - 2, limZ + 3]], ['wireBlue', 'wireBlack'], 0.6, [1.4, 0, 0]),
    ],
    w10: [
      ...bundle([[pi[0], pi[1], -75], [170, b, -120], [post, b, -post], [post, dk, -post], [P.deck.w / 2 + 6, top, -post], [ax + 8, servoY, az + 10]], servo3, 0.7, [0, 0, 1.6]),
      ...bundle([[P.deck.w / 2 + 6, top + 2, -post], [0, top + 2, -P.deck.w / 2 + 6], [-post, top + 6, -post], [-ax - 8, servoY, az + 10]], servo3, 0.7, [0, 1.6, 0]),
    ],
    w11: bundle([[pi[0], pi[1], -30], [175, b, 100], [post, b, post - 8], [post, dk, post - 8], [P.deck.w / 2 + 6, top, post - 8], [-150, top, P.deck.w / 2 - 12], [-112, top + 10, 90], [pin[0] - 6, pin[1] - 40, pin[2] + 6], pin], servo3, 0.7, [0, 1.6, 0]),
    w12: bundle([buckOut, [x + 20, b, 140], [60, b, 160], [-40, b + 2, 120], [-80, L.discTop - 30, 40], [L.carouselX, L.discTop - 30, 20]], ['wireOrange', 'wireBlack'], 1.1, [0, 0, 2.4]),
  };
}

// Cartridge harness (cartridge coordinates). c2 and c4 are drawn with the LiPo and ESP32 parts.
export function cartRoutes() {
  return {
    c1: [{ mat: 'wireRed', r: 0.5, pts: [[22, -29, 12], [30, -27, 12], [37.5, -23.4, 11]] }, { mat: 'wireBlack', r: 0.5, pts: [[22, -29, -12], [32, -27, 2], [37.5, -23.4, 23]] }],
    // LiPo JST plug (at the sled's inner stop) to the charger's B+ / B- pads, going round the cell.
    c2: [{ mat: 'wireRed', r: 0.5, pts: [[17.5, -20.5, -14], [19, -22.6, -6], [20, -22.8, 4], [28, -22.9, 9], [37.5, -23.3, 11]] },
      { mat: 'wireBlack', r: 0.5, pts: [[17.5, -20.5, -16], [18, -22.6, -8], [19, -22.8, 6], [22, -22.9, 18], [37.5, -23.3, 23]] }],
    c3: bundle([[16, -23, 12], [5, -17, 8], [-12, -17, 2], [-24, -20, -1.7]], ['wireRed', 'wireBlack'], 0.5, [0, 0, 1.2]),
    c5: [{ mat: 'wireBlue', r: 0.45, pts: [[-6, -19.5, -2], [20, -6, 2], [50, 3, 12], [60, 6, 16]] }, { mat: 'wireBlue', r: 0.45, pts: [[-4, -19.5, -2], [22, -6, 0], [50, 3, 6], [60, 6, 8]] }],
    c6: bundle([[40, 16.5, -22], [30, 0, -26], [0, -14, -24], [-10, -19.5, -18.3]], ['wireBlue', 'wireBlack'], 0.45, [1, 0, 0]),
  };
}
