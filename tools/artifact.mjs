// يحوّل ناتج البناء إلى صفحة واحدة لمعاينة claude.ai (CSS وJS مضمّنان، والوسائط ملفات مرافقة)
import fs from 'node:fs'; import path from 'node:path';
const dir = 'dist-artifact';
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css = [...html.matchAll(/href="\.\/(assets\/[^"]+\.css)"/g)].map(m => fs.readFileSync(path.join(dir, m[1]), 'utf8')).join('\n');
const js = [...html.matchAll(/src="\.\/(assets\/[^"]+\.js)"/g)].map(m => fs.readFileSync(path.join(dir, m[1]), 'utf8')).join('\n');
const out = `<title>دِيرَة DEERA</title>
<meta name="description" content="منصة التدريس البصري التفاعلي لمنهج دولة الكويت: المسيرة والكيان — الصف العاشر">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Reem+Kufi:wght@500;600;700&display=swap">
<style>${css.replace(/url\(\.\/(?:assets\/)?/g, 'url(assets/')}</style>
<div id="app" class="view-boot" dir="rtl" lang="ar"><div class="loading"><span></span>دِيرَة</div></div>
<script>document.documentElement.dir='rtl';document.documentElement.lang='ar';</script>
<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>
`;
fs.writeFileSync(path.join(dir, 'deera.html'), out);
const fonts = fs.readdirSync(path.join(dir, 'assets')).filter(f => f.endsWith('.woff2'));
console.log('artifact html', (out.length / 1024).toFixed(0) + 'KB', 'fonts', fonts.length);
