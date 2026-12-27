const fs = require('fs');
const path = require('path');
const { ROUTE_META, applyMeta, esc } = require('../seo-meta');

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const dist = path.join(__dirname, '..', 'dist');
const build = path.join(__dirname, '..', 'build');


// Prerender per-route index.html with correct SEO meta (static hosting:
// crawlers must not see the homepage title on every URL).
async function prerender() {
  const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  for (const [route, meta] of Object.entries(ROUTE_META)) {
    if (route === '/' || !meta) continue;
    const dir = path.join(dist, route);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), applyMeta(shell, meta, 'https://vaziro.in' + route));
  }
  // Sitemap with live professional profiles (build-time fetch, static fallback).
  try {
    const r = await fetch('https://api.vaziro.in/api/professionals', { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    const pros = (j && j.data && j.data.professionals) || [];
    const seen = new Set(); const today = new Date().toISOString().slice(0, 10);
    const urls = Object.keys(ROUTE_META).map((u) => ({ loc: 'https://vaziro.in' + u, pri: u === '/' ? '1.0' : u.startsWith('/services/') ? '0.9' : '0.7' }));
    for (const pro of pros) {
      const slug = pro.slug || pro.id;
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      urls.push({ loc: 'https://vaziro.in/professionals/' + slug, pri: '0.8' });
      const role = (pro.category && pro.category.name) || pro.title || 'Professional';
      const dir = path.join(dist, 'professionals', slug);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), applyMeta(shell, {
        title: `${pro.name} — ${role} in Delhi NCR | Vaziro`,
        description: (pro.bio || `Hire ${pro.name}, ${role} in Delhi NCR, through Vaziro.`).slice(0, 300),
        image: pro.avatarUrl || undefined,
      }, 'https://vaziro.in/professionals/' + slug));
    }
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${today}</lastmod><priority>${u.pri}</priority></url>`).join('\n') + '\n</urlset>\n';
    fs.writeFileSync(path.join(dist, 'sitemap.xml'), xml);
    console.log(`✅ Prerendered SEO pages + sitemap (${urls.length} URLs)`);
  } catch (e) {
    console.log('⚠️ Profile prerender skipped:', e.message);
  }
}
prerender().then(() => { copyDir(dist, build); console.log('✅ Successfully mirrored dist to build directory for deployment compatibility'); });

