"""Run from docs.py: the one clean file to send to whoever orders. CSV and a printable page."""
import html as _h
def why(r): return '. '.join(x[:1].upper() + x.rstrip('.')[1:] for x in (next((v for d in (LATER, HOME) for k, v in d.items() if r[1].startswith(k)), ''), r[8]) if x)
SECT = [('buy', 'ORDER NOW', 'Buy'), ('home', 'GET FROM HOME OR BORROW', 'Borrow'), ('tool', 'TOOLS: BORROW FIRST', 'Borrow'), ('later', 'OPTIONAL OR LATER: NOT NEEDED FOR THE DEMO', 'Later')]
spare = [('Spares', 'Spare ESP32 DevKitC-32E', 1, 1, 'If one board fails, the dock stops', 'https://www.digikey.com/en/products/result?keywords=ESP32-DEVKITC-32E', 'search', 8, 'Optional, but it saves a week of shipping'), ('Spares', 'Spare TMC2209 driver', 1, 1, 'If the driver fails, the lift stops', A('BIGTREETECH TMC2209 V1.3'), 'search', 7, 'Optional')]
def rows(k):
    if k == 'tool': return [('Tools', t[0], 1, 1, t[1], A(t[0].split(':')[0].split(',')[0]), 'search', t[2], '' if t[3] == 'needed' else 'Optional') for t in T if t[2]]
    if k == 'later': return [r for r in L if tier(r) == k] + spare
    R = [r for r in L if tier(r) == k]; G = list(dict.fromkeys(r[0] for r in R)); return sorted(R, key=lambda r: G.index(r[0]))
num, data = 0, {}
for k, _, _ in SECT:
    data[k] = []
    for r in rows(k): num += 1; data[k].append((num, r))
summ = [('Order now', f'${tot}', f"{len(data['buy'])} items, before tax and shipping"), ('From home or borrowed', '$0', f'about ${home} if you had to buy it all'), ('Tools, borrowed', '$0', f'about ${tools} if you had to buy every needed one'), ('Later', f'${later + 15}', 'charging in the dock, front and back panels, two spares')]
with open('FINAL-ORDER-LIST.csv', 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f); w.writerow(['SUMMARY', 'Cost (est. USD)', 'What it covers']); w.writerows(summ); w.writerow([])
    w.writerow(['No.', 'When', 'Borrow or buy', 'Group', 'Item', 'Quantity to buy', 'Est. price USD (whole line)', 'Link', 'Link type', 'What it is for', 'Check before you order', 'Done'])
    for k, t, b in SECT:
        for n, r in data[k]: w.writerow([n, t, b, r[0], r[1], r[2], r[7], r[5], r[6], r[4], why(r), ''])
    for r in sorted(P, key=lambda r: (r['step'], r['name'])): w.writerow(['', 'PRINT (do not buy)', 'Print', 'Printed parts', r['name'], r['qty'], 0, 'file ' + r['file'], 'file', f"{r['mat']}, {r['slice']['grams']:.0f} g each", 'Optional, only for that drone' if r['id'] in ('saddle-m4td', 'saddle-any') else '', ''])
e = lambda x: _h.escape(str(x))
H_ = ["""<!doctype html><html lang="en"><meta charset="utf-8"><title>Aegis order list</title><style>@page{size:letter landscape;margin:11mm}*{box-sizing:border-box}body{font:9.5pt/1.35 Arial,sans-serif;color:#111;margin:0}h1{font-size:19pt;margin:0 0 4px}h2{font-size:13pt;margin:16px 0 4px;break-after:avoid}table{border-collapse:collapse;width:100%;table-layout:fixed}th,td{border:1px solid #bbb;padding:4px 5px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#1d3340;color:#fff}thead{display:table-header-group}tr{break-inside:avoid}.s{width:70%}.g td{background:#e8eef1;font-weight:bold}a{color:#0b5394}.b{display:inline-block;width:11px;height:11px;border:1.3px solid #333}li{margin:2px 0}</style><h1>Aegis: final order list</h1><p>One dock, two identical modules (electronics for one) and one Skydio X10 mount. December 10, 2026.</p><table class="s"><tr><th>Summary<th style="width:18%">Est. cost<th style="width:52%">What it covers</tr>"""]
H_ += [f'<tr><td><b>{e(a)}</b><td><b>{e(b)}</b><td>{e(c)}</tr>' for a, b, c in summ]
H_.append("""</table><h2>Before you order</h2><ol><li>Order items 1 to 4 first. Other parts are printed to fit them.</li><li>Pick sellers that deliver by Friday, December 18. Holiday shipping is slow.</li><li>"Product" links go to one listing. "Search" links open a search, so match the size in the last column.</li><li>Prices are estimates. Most could not be checked live, so trust the price in the cart.</li><li>Check what the team already owns, such as filament, wire and screws, and cross it off.</li></ol>""")
for k, t, b in SECT:
    H_.append(f'<h2>{t}</h2><table><thead><tr><th style="width:3%"><th style="width:4%">No.<th style="width:29%">Item<th style="width:5%">Qty<th style="width:6%">Est. $<th style="width:7%">Buy?<th style="width:7%">Link<th style="width:17%">What it is for<th>Check before you order</tr></thead>')
    last = ''
    for n, r in data[k]:
        if r[0] != last and k in ('buy',): H_.append(f'<tr class="g"><td colspan="9">{e(r[0])}</tr>')
        last = r[0]; H_.append(f'<tr><td><span class="b"></span><td>{n}<td>{e(r[1])}<td>{r[2]}<td>{r[7]}<td>{b}<td><a href="{e(r[5])}">{r[6]}</a><td>{e(r[4])}<td>{e(why(r))}</tr>')
    H_.append('</table>')
H_.append(f"<h2>PRINT: {sum(r['qty'] for r in P)} pieces, do not buy</h2><p>One spool of each covers these: {g['PLA']:.0f} g PLA, and {need:.0f} g PETG without the optional Matrice 4TD saddle.</p><table><thead><tr><th style='width:40%'>Part<th style='width:8%'>Pieces<th style='width:10%'>Material<th style='width:10%'>g each<th>Note</tr></thead>")
H_ += [f"<tr><td>{e(r['name'])}<td>{r['qty']}<td>{r['mat']}<td>{r['slice']['grams']:.0f}<td>{'Optional, only for that drone' if r['id'] in ('saddle-m4td', 'saddle-any') else ''}</tr>" for r in sorted(P, key=lambda r: (r['step'], r['name']))]
open('build/FINAL-ORDER-LIST.html', 'w', encoding='utf-8').write('\n'.join(H_) + '</table></html>')
