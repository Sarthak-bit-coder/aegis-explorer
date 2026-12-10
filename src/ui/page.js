// Small helpers shared by the written pages (Modules, Officer app, Engineering, Safety, What exists, Open source, Lean canvas).
export const ext = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
export const head = (h, lead) => `<div class="view-head"><h1>${h}</h1><p class="lead">${lead}</p></div>`;
export const section = (h, body) => `<section class="psec"><h2 class="section-title">${h}</h2>${body}</section>`;
export const table = (cols, rows, label) => `<div class="table-wrap" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
export const picture = (id, alt, w, h) => `<img class="render" src="${import.meta.env.BASE_URL}img/${id}.webp" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
export const flow = (steps) => `<ol class="flow">${steps.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>`;
/** Officer app pages are built beside this site (vite.config.js). */
export const APP = (page) => encodeURI(`${import.meta.env.BASE_URL}Module/Police app software/${page}.html`);
export const REPO = 'https://github.com/Sarthak-bit-coder/aegis-explorer';
