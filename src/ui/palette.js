// Command palette: Ctrl+K (or ⌘K, or the header button) searches tabs and every 3D part and jumps to it.
// The part catalog loads the first time the palette opens.

const SCENES = { dock: 'Dock', cartridge: 'Cartridge', drone: 'Drone' };
/** A few words around the first match, so the reader sees why a row came up. */
const snip = (t, q) => { const k = t.toLowerCase().indexOf(q), a = Math.max(0, k - 30); return `${a ? '…' : ''}${t.slice(a, k + q.length + 40)}…`; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function startPalette(tabs, button) {
  const dlg = document.createElement('dialog');
  dlg.className = 'palette';
  dlg.setAttribute('aria-label', 'Search tabs and parts');
  dlg.innerHTML = `<input type="search" placeholder="Search tabs and parts" aria-label="Search tabs and parts" aria-controls="pal-list" aria-autocomplete="list">
    <ul id="pal-list" role="listbox" aria-label="Results"></ul>
    <p class="small muted pal-help">↑ ↓ to move, Enter to open, Esc to close</p>`;
  document.body.append(dlg);
  const input = dlg.querySelector('input'), list = dlg.querySelector('ul');
  let items = tabs.map(([id, label]) => ({ name: label, where: 'Tab', hash: id }));
  let shown = [], active = 0, loaded = false;

  async function load() {
    if (loaded) return;
    loaded = true;
    const { default: data } = await import('../data/parts.json');
    items = items.concat(data.meshes.filter((m) => SCENES[m.scene]).map((m) => ({ name: m.name, where: `${SCENES[m.scene]} part`, hash: `${m.scene}/${m.id}`, text: m.does })));
    render();
  }
  function render() {
    const q = input.value.trim().toLowerCase();
    const rank = (i) => (i.name.toLowerCase().includes(q) ? 0 : 1); // name matches before description matches
    shown = items.filter((i) => !q || `${i.name} ${i.where} ${i.text || ''}`.toLowerCase().includes(q)).sort((a, b) => rank(a) - rank(b)).slice(0, 40);
    active = Math.min(active, Math.max(0, shown.length - 1));
    list.innerHTML = shown.length
      ? shown.map((i, k) => `<li role="option" id="pal-${k}" aria-selected="${k === active}" data-k="${k}"><span>${esc(i.name)}${q && i.text && !i.name.toLowerCase().includes(q) ? `<small class="pal-snip">${esc(snip(i.text, q))}</small>` : ''}</span><span class="small muted">${i.where}</span></li>`).join('')
      : '<li class="muted small pal-empty">No tab or part matches. Try a shorter word, like "servo" or "rail".</li>';
    input.setAttribute('aria-activedescendant', shown.length ? `pal-${active}` : '');
    list.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }
  function go(k) {
    const i = shown[k];
    if (!i) return;
    dlg.close();
    location.hash = i.hash;
  }
  function open() {
    if (dlg.open) return;
    input.value = ''; active = 0;
    render(); dlg.showModal(); input.focus();
    load();
  }

  input.addEventListener('input', () => { active = 0; render(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length); render(); }
    if (e.key === 'Enter') { e.preventDefault(); go(active); }
  });
  list.addEventListener('click', (e) => { const li = e.target.closest('[data-k]'); if (li) go(+li.dataset.k); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // click outside the box closes it
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); } });
  button.addEventListener('click', open);
  if (/Mac|iPhone|iPad/.test(navigator.platform)) { button.querySelector('kbd').textContent = '⌘ K'; button.setAttribute('aria-label', 'Search tabs and parts (Command+K)'); }
}

/** Soft gold glow that follows the cursor over 3D stages, buttons and cards (CSS reads --mx and --my). */
export function startSpotlight() {
  addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('.stage, button, .btn, .card');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
}
