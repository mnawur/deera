// نقطة الدخول — دِيرَة | DEERA
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import '@fontsource/reem-kufi/arabic-600.css';
import '@fontsource/amiri/arabic-400.css';
import './styles/base.css';
import './styles/app.css';
import './styles/scenes.css';
import { home, start, presenter, remote } from './studio/app';

function route() {
  (window as any).__deeraTeardown?.();
  const hsh = location.hash.replace('#', '');
  if (hsh === 'presenter') return presenter();
  if (hsh === 'remote') return remote();
  const m = hsh.match(/^(u\d(?:l\d|eval|proj))$/);
  if (m) return start(m[1]);
  home();
}
window.addEventListener('hashchange', route);
route();

// العمل دون اتصال: عامل خدمة عند النشر المستقل (لا يعمل داخل إطار claude.ai)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.endsWith('claude.ai') && !location.hostname.includes('claudeusercontent')) {
  navigator.serviceWorker.register('./sw.js').catch(() => { });
}
