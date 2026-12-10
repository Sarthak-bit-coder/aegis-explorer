// Page side of the AI call reader. The model turns the call into fields. The page trusts none of it: a quote that is not in the call
// is thrown away, and a module it names is only offered as a button for a person to press.
const same = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Keep only what the call itself supports. types: the module types the app knows. -> { type, quote, people, hazards, place } */
export function grounded(fields, text, types) {
  const inCall = (q) => typeof q === 'string' && same(q).length >= 3 && same(text).includes(same(q));
  const quote = inCall(fields?.quote) ? fields.quote.trim() : null;
  return {
    type: quote && Object.hasOwn(types, fields.type ?? '') ? fields.type : null, quote,
    people: Number.isInteger(fields?.people) && fields.people > 0 && fields.people < 1000 ? fields.people : null,
    hazards: (Array.isArray(fields?.hazards) ? fields.hazards : []).filter(inCall).slice(0, 5),
    place: inCall(fields?.place) ? fields.place.trim() : null,
  };
}

/** Asks the reader at /api/read-call, or another one with the same JSON at VITE_CALL_READER (its address must also be in the connect-src rule in vercel.json). */
export async function readCall(text, types, fetchImpl = globalThis.fetch, url = import.meta.env?.VITE_CALL_READER ?? '/api/read-call') {
  try {
    const r = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.fields) return { ok: true, ...grounded(j.fields, text, types) };
    return { ok: false, reason: r.status === 503 ? 'Not set up on this server (no model key).' : [404, 405].includes(r.status) || r.ok ? 'Not available on this host.' : String(j.error ?? `server returned ${r.status}`) };
  } catch { return { ok: false, reason: 'Could not reach the server.' }; }
}
