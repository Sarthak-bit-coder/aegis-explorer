// Light (white page) by default, whatever the system setting; dark only when the visitor picks it. The pick is saved.
const KEY = 'aegis-theme';
export const isDark = () => document.documentElement.dataset.theme === 'dark';

export function initTheme(btn) {
  const saved = localStorage.getItem(KEY);
  if (saved) document.documentElement.dataset.theme = saved;
  const paint = () => {
    btn.textContent = isDark() ? '☀' : '☾';
    btn.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
    dispatchEvent(new CustomEvent('themechange'));
  };
  btn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem(KEY, next);
    paint();
  });
  paint();
}
