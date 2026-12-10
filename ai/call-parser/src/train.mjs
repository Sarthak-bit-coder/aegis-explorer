// Train the small module classifier: multinomial logistic regression on the synthetic calls.
//   node ai/call-parser/src/train.mjs   -> writes src/weights.json (a few hundred KB, loads in the browser)
// Seconds on a laptop CPU. No GPU, no download, no API key.
import { readFileSync, writeFileSync } from 'node:fs';
import { features } from './features.js';

export const LABELS = ['BLD', 'NAL', 'FLT', 'COM', 'NONE'];
const load = (f) => readFileSync(new URL(f, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
// Plus 70 of the 100 hand-written emergency calls (index % 10 < 7), repeated 5 times so real wording counts as much as templates.
// The other 30 stay unseen for bench/eval.mjs --set emergency-test.
const hand = JSON.parse(readFileSync(new URL('../data/emergency100.json', import.meta.url))).filter((_, i) => i % 10 < 7).map(([module, , text]) => ({ module, text }));
const train = [...load('../data/train.jsonl'), ...Array(5).fill(hand).flat()];

// Vocabulary: features seen at least twice.
const count = new Map();
const X = train.map((r) => features(r.text));
for (const fs of X) for (const f of fs) count.set(f, (count.get(f) ?? 0) + 1);
const vocab = new Map([...count].filter(([, c]) => c >= 2).map(([f], i) => [f, i]));
const rows = X.map((fs) => fs.map((f) => vocab.get(f)).filter((i) => i !== undefined));
const y = train.map((r) => LABELS.indexOf(r.module));

const K = LABELS.length, D = vocab.size, W = Array.from({ length: K }, () => new Float64Array(D)), b = new Float64Array(K);
const L2 = 1e-4, EPOCHS = 12;
let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const order = rows.map((_, i) => i);
for (let e = 0; e < EPOCHS; e++) {
  const lr = 0.5 / (1 + e);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  for (const n of order) {
    const xs = rows[n], z = b.map((bk, k) => bk + xs.reduce((s, i) => s + W[k][i], 0) / Math.sqrt(xs.length || 1));
    const m = Math.max(...z), ex = z.map((v) => Math.exp(v - m)), sum = ex.reduce((a, c) => a + c, 0);
    for (let k = 0; k < K; k++) {
      const g = ex[k] / sum - (k === y[n] ? 1 : 0), s = lr * g / Math.sqrt(xs.length || 1);
      b[k] -= lr * g;
      for (const i of xs) W[k][i] -= s + lr * L2 * W[k][i];
    }
  }
}
// Store only features with a weight that matters, rounded, to keep the file small.
const weights = {};
for (const [f, i] of vocab) {
  const v = W.map((r) => Math.round(r[i] * 1000) / 1000);
  if (v.some((x) => Math.abs(x) >= 0.02)) weights[f] = v;
}
writeFileSync(new URL('./weights.json', import.meta.url), JSON.stringify({ labels: LABELS, bias: [...b].map((x) => +x.toFixed(3)), weights }));
console.log(`trained on ${train.length} calls, ${Object.keys(weights).length} of ${D} features kept`);
