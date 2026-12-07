// Separate AI layer for the suggestion model: pulls keywords out of a call and attaches research points.
// Pure functions, no network. The suggestion model (logic.js recommend) reads this layer and keeps the abstain rule.
// shortcut: phrase matching with one-clause negation, no typo repair or stemming beyond a plural s; swap for a model call if real calls miss.

export const LEXICON = {
  BLD: ['bleeding', 'blood', 'stab', 'cut', 'wound', 'gunshot'],
  NAL: ['overdose', 'unresponsive', 'blue lips', 'pills', 'not breathing', 'needle'],
  COM: ['no phone', 'stranded', 'trapped', 'lost'],
  FLT: ['water', 'swimmer', 'drowning', 'reservoir', 'river', 'shore', 'struggling'],
};

// Why each module type fits. Team notes for the demo, not medical advice; a clinician must confirm before real use.
export const RESEARCH = {
  BLD: 'Heavy bleeding: a tourniquet or pressure dressing buys time before crews arrive. Unverified, confirm with a medical director.',
  NAL: 'Suspected opioid overdose: unresponsive, blue lips; nasal naloxone is the usual first aid. Unverified, confirm with a medical director.',
  COM: 'Person cut off from help: a one-way phone or radio lets dispatch talk to them. Unverified.',
  FLT: 'Person in open water: a throw float gives something to hold until rescuers arrive. Unverified.',
};

// A negator just before the phrase ("no bleeding", "not bleeding") cancels it. Phrases that start with a negator ("no phone", "not breathing") match whole.
const NEG = /\b(no|not|isn't|without|never)\s+(\w+\s+)?$/;

/** { hits: {type: [phrase]}, negated: [phrase], research: {type: text} } */
export function extract(text) {
  const low = String(text ?? '').toLowerCase().replace(/\s+/g, ' ');
  const hits = {}, negated = [];
  for (const [type, words] of Object.entries(LEXICON)) {
    hits[type] = [];
    for (const phrase of words) {
      const m = new RegExp(`\\b${phrase}s?\\b`).exec(low);
      if (!m) continue;
      if (NEG.test(low.slice(0, m.index))) negated.push(phrase);
      else hits[type].push(phrase);
    }
  }
  return { hits, negated, research: RESEARCH };
}
