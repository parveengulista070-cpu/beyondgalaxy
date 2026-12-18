const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const BOT_DIR = path.join(__dirname, '..', 'blox-fruits-bot');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.gif': 'image/gif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function getLiveFruits() {
  const staticList = readJsonSafe(path.join(PUBLIC_DIR, 'data', 'fruits.json'), []);
  const configs = readJsonSafe(path.join(BOT_DIR, 'data', 'guild-configs.json'), {});
  const firstGuild = Object.values(configs)[0] || {};
  const overrides = firstGuild.fruitOverrides || {};

  return staticList.map((fruit) => {
    const custom = overrides[fruit.id];
    return custom ? { ...fruit, ...custom } : fruit;
  });
}

function getLiveStock() {
  const stockAll = readJsonSafe(path.join(BOT_DIR, 'data', 'stock.json'), {});
  return (
    Object.values(stockAll)[0] || {
      normal: [],
      mirage: [],
      updatedAt: null,
      updatedBy: null,
    }
  );
}

function getLiveTrades() {
  const tradesAll = readJsonSafe(path.join(BOT_DIR, 'data', 'trades.json'), {});
  return Object.values(tradesAll)
    .filter((t) => t && t.status !== 'cancelled')
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 30);
}

function getLiveLeaderboard() {
  const usersAll = readJsonSafe(path.join(BOT_DIR, 'data', 'users.json'), {});
  return Object.entries(usersAll)
    .map(([key, rec]) => ({
      userId: key.split(':')[1] || key,
      level: rec.level || 0,
      xp: rec.xp || 0,
      vouches: (rec.vouches || []).length,
      inventoryCount: Object.values(rec.inventory || {}).reduce((s, n) => s + n, 0),
    }))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 15);
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache',
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/fruits') return sendJson(res, 200, { fruits: getLiveFruits() });
  if (urlPath === '/api/stock') return sendJson(res, 200, getLiveStock());
  if (urlPath === '/api/trades') return sendJson(res, 200, { trades: getLiveTrades() });
  if (urlPath === '/api/leaderboard') return sendJson(res, 200, { leaderboard: getLiveLeaderboard() });

  const safePath = path.normalize(urlPath === '/' ? '/index.html' : urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`🌐 Blox Fruits Galaxy Values website running at http://localhost:${PORT}`);
});
