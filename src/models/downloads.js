// URLs of the print files, cutting files and Blender renders that exist (lists come from vite.config.js, so no link is ever broken).
import assets from 'virtual:aegis-assets';

const base = import.meta.env.BASE_URL, files = new Set(assets.files), renders = new Set(assets.renders);

export const fileUrl = (name) => (files.has(name) ? `${base}stl/${name}` : null);
export const renderFor = (id) => (renders.has(id) ? `${base}renders/${id}.jpg` : null);
export const zipUrl = `${base}stl/aegis-print-files.zip`;
