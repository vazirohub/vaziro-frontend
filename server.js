const express = require('express');
const path = require('path');
const fs = require('fs');
const { ROUTE_META, applyMeta, esc } = require('./seo-meta');

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 3000;
const distPath = path.join(__dirname, 'dist');

// If dist directory doesn't exist, build it
if (!fs.existsSync(path.join(distPath, 'index.html'))) {
  console.log('Dist not found, running build...');
  try {
    const { execSync } = require('child_process');
    execSync('npm run build', { stdio: 'inherit' });
  } catch (err) {
    console.error('Build execution failed:', err);
  }
}

// Basic security headers on every response
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
  next();
});


// Dynamic sitemap: static + service landing pages + live professional profiles.
let sitemapCache = { at: 0, xml: '' };
app.get('/sitemap.xml', async (req, res) => {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  if (Date.now() - sitemapCache.at < 3600e3 && sitemapCache.xml) return res.send(sitemapCache.xml);
  const today = new Date().toISOString().slice(0, 10);
  const urls = Object.keys(ROUTE_META).map((u) => ({ loc: 'https://vaziro.in' + u, pri: u === '/' ? '1.0' : u.startsWith('/services/') ? '0.9' : '0.7' }));
  try {
    const r = await fetch('https://api.vaziro.in/api/professionals', { signal: AbortSignal.timeout(5000) });
    const j = await r.json();
    const pros = (j && j.data && j.data.professionals) || [];
    const seen = new Set();
    for (const pro of pros) {
      const slug = pro.slug || pro.id;
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      urls.push({ loc: 'https://vaziro.in/professionals/' + slug, pri: '0.8' });
    }
  } catch (e) { /* sitemap still valid without profiles */ }
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${today}</lastmod><priority>${u.pri}</priority></url>`).join('\n') +
    '\n</urlset>\n';
  sitemapCache = { at: Date.now(), xml };
  res.send(xml);
});

// Serve static assets from dist. Only content-hashed build assets get
// long-term immutable caching; unhashed files (robots.txt, sitemap.xml,
// logos, videos) must stay refreshable.
app.use(
  express.static(distPath, {
    index: false,
    setHeaders: (res, filePath) => {
      if (/[/\\]assets[/\\].+-[A-Za-z0-9_-]{8,}\.(js|css|png|jpe?g|webp|svg|woff2?)$/.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (/\.(html|xml|txt|webmanifest)$/.test(filePath) || /[/\\]sw\.js$/.test(filePath)) {
        // PWA manifest + service worker must always revalidate so updates land.
        res.setHeader('Cache-Control', 'no-cache');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  })
);

// Fallback for client-side routing with no-cache on HTML so users always get the latest release.
// API paths and file-like paths get a real 404 instead of the SPA shell (soft-404).
app.get('*', async (req, res) => {
  if (req.path.startsWith('/api/') || /\.[A-Za-z0-9]{1,10}$/.test(req.path)) {
    return res.status(404).send('Not found');
  }
  const indexPath = path.join(distPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    let html = fs.readFileSync(indexPath, 'utf8');
    const canonical = 'https://vaziro.in' + (req.path === '/' ? '/' : req.path);
    let meta = ROUTE_META[req.path];
    const proMatch = req.path.match(/^\/professionals\/([^/]+)$/);
    if (!meta && proMatch) {
      try {
        const r = await fetch('https://api.vaziro.in/api/professionals/' + encodeURIComponent(proMatch[1]), { signal: AbortSignal.timeout(4000) });
        const j = await r.json();
        const pro = j && (j.data && (j.data.professional || j.data));
        if (pro && pro.name) {
          const role = (pro.category && pro.category.name) || pro.title || 'Professional';
          meta = {
            title: `${pro.name} — ${role} in Delhi NCR | Vaziro`,
            description: (pro.bio || `Hire ${pro.name}, ${role} in Delhi NCR, through Vaziro. Compare profile, experience and rates, and request a quote free.`).slice(0, 300),
            image: pro.avatarUrl || undefined,
          };
        }
      } catch (e) { /* fall back to default meta */ }
    }
    if (/^\/(admin|dashboard|chat|credits|profile|login|signup|payment|verify|jobs)/.test(req.path)) {
      html = html.replace(/(<meta name="robots" content=")[^"]*(")/, '$1noindex, nofollow$2');
    }
    res.type('html').send(applyMeta(html, meta, canonical));
  } else {
    res.status(503).send('Site is updating, please refresh in a moment.');
  }
});


const server = app.listen(PORT, () => {
  console.log(`🚀 Vaziro Frontend running on port ${PORT}`);
});

// Hostinger optimization: Close idle connections quickly to avoid process exhaustion
server.keepAliveTimeout = 5000;
server.headersTimeout = 6000;

const gracefulShutdown = (signal) => {
  console.log(`${signal} signal received: closing HTTP server and terminating frontend process gracefully`);

  // Hard exit fallback after 3 seconds so Hostinger never accumulates zombie processes
  const forceTimer = setTimeout(() => {
    console.error('Graceful shutdown timeout exceeded, forcing process exit.');
    process.exit(0);
  }, 3000);
  forceTimer.unref();

  server.close(() => {
    console.log('Frontend HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

