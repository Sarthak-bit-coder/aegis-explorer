import { part, add, rbox, finish, M } from './_kit.js';

// 12 V 5 A wall adapter, on the table beside the dock. Its lead to the power jack is link w10 in the harness.
export const PSU_SPOT = [370, 0, 80];
export function build() {
  const g = part(PSU_SPOT);
  add(g, rbox(110, 30, 50, 6), M.chip, [0, 15, 0]);
  add(g, rbox(60, 0.4, 30, 0.2), M.plaGray, [0, 30.1, 0]); // rating label
  return finish(g);
}
