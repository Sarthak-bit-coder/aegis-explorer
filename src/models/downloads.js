// URLs of the STL downloads and the Blender renders that exist (lists come from vite.config.js, so no link is ever broken).
import assets from 'virtual:aegis-assets';

const base = import.meta.env.BASE_URL, stl = new Set(assets.stl), renders = new Set(assets.renders);

export const stlFor = (id) => (stl.has(id) ? `${base}stl/${id}.stl` : null);
export const renderFor = (id) => (renders.has(id) ? `${base}renders/${id}.png` : null);
export const stlZip = { url: `${base}stl/aegis-stl.zip`, count: stl.size };
