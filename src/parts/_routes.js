import { layout } from './_dock.js';
import { TRAY } from './_elec.js';
import { PIN_SPOT } from './release-pin-holder.js';
import { armPivot } from './arm-servos.js';

// Cable routes shared by the wiring and the clips that hold it. World coordinates (mm).
export function routes(P) {
  const L = layout(P), b = L.baseTop + 3, x = TRAY.x, post = P.deck.w / 2 - P.deck.post - 2, dk = L.deckBottom - 4;
  const [ax, , az] = armPivot(P, 1);
  return [
    { mat: 'wireRed', r: 1.6, pts: [[x - 20, b + 12, -135], [x - 20, b + 6, -118], [x - 20, b + 8, -100]] },              // PSU -> tray
    { mat: 'wireBlack', r: 1.6, pts: [[x - 26, b + 12, -135], [x - 26, b + 6, -118], [x - 26, b + 8, -100]] },
    { mat: 'rubber', r: 2.2, pts: [[x - 30, b + 12, 30], [150, b, 30], [L.towerX + 22, b + 2, 26], [L.towerX + 4, b + 8, 22]] }, // lift motor
    { mat: 'rubber', r: 2.2, pts: [[x - 30, b + 12, 45], [150, b, 120], [40, b, 200], [-130, b, 200], [-130, b, 60], [L.carouselX, b + 8, 22]] }, // carousel motor
    { mat: 'wireYellow', r: 1.4, pts: [[x - 30, b + 12, 60], [post, b, post], [post, dk - 40, post], [post, dk, post - 20], [-40, dk, 60], [PIN_SPOT[0] + 30, dk, PIN_SPOT[1]]] }, // NFC + release pin
    { mat: 'wireRed', r: 1.4, pts: [[x - 30, b + 12, -60], [post, b, -post], [post, dk - 10, -post], [P.deck.w / 2 + 6, L.deckTop + 6, -post], [ax + 4, L.deckTop + 30, az - 18]] }, // arm servos
  ];
}
