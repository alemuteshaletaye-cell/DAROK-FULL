import fs from 'node:fs';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const BLOCKED_PREFIXES = ['/node_modules', '/server.js', '/package.json', '/package-lock.json', '/metadata.json'];

app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (BLOCKED_PREFIXES.some((prefix) => reqPath === prefix || reqPath.startsWith(`${prefix}/`))) {
    return res.status(404).end();
  }
  next();
});

app.all('/api/*', (req, res) => {
  res.status(404).json({ ok: false, error: 'Not found' });
});

app.get('/sw.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Service-Worker-Allowed', '/');
  res.sendFile(path.join(__dirname, 'sw.js'));
});

app.get(['/manifest.webmanifest', '/delivery.webmanifest'], (req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, path.basename(req.path)));
});

app.get(['/delivery', '/delivery/', '/delivery.html'], (req, res) => {
  try {
    let html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    html = html
      .replace(
        /<html lang="am">/,
        '<html lang="am" data-boot-role="delivery">'
      )
      .replace(
        /<title>[\s\S]*?<\/title>/,
        '<title>ዳሪክ ዲሊቨሪ - Darik Delivery | Home Delivery App</title>'
      )
      .replace(
        /<meta name="apple-mobile-web-app-title" content="[^"]*"\s*\/?>/,
        '<meta name="apple-mobile-web-app-title" content="Darik Deliv" />'
      )
      .replace(
        /<link id="app-icon" rel="icon" type="image\/svg\+xml" href="[^"]*"\s*\/?>|<link rel="icon" type="image\/svg\+xml" href="[^"]*"\s*\/?>/,
        '<link id="app-icon" rel="icon" type="image/svg+xml" href="./delivery-icon.svg" />'
      )
      .replace(
        /<link id="app-apple-icon" rel="apple-touch-icon" href="[^"]*"\s*\/?>|<link rel="apple-touch-icon" href="[^"]*"\s*\/?>/,
        '<link id="app-apple-icon" rel="apple-touch-icon" href="./delivery-apple-touch-icon.png" />'
      )
      .replace(
        /<link id="app-manifest" rel="manifest" href="[^"]*"\s*\/?>|<link rel="manifest" href="[^"]*"\s*\/?>/,
        '<link id="app-manifest" rel="manifest" href="./delivery.webmanifest" />'
      )
      .replace(
        /<meta name="description" content="[^"]*"\s*\/?>/,
        '<meta name="description" content="ዳሪክ ዲሊቨሪ (Darik Delivery) — ባህላዊ ቡና እና ትኩስ ምግቦችን በቀጥታ ወደ ቤትዎ ይዘዙ።" />'
      );
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(html);
  } catch (err) {
    res.status(500).send('Failed to load Delivery App');
  }
});

app.use(
  express.static(__dirname, {
    dotfiles: 'ignore',
    index: 'index.html',
  }),
);

app.get('*', (req, res, next) => {
  if (path.extname(req.path)) {
    return next();
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
