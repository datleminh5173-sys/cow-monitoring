import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, 'dist');
const PORT = Number(process.env.PORT || 5174);
const HOST = process.env.HOST || '0.0.0.0';
const AI_UPSTREAM_HOST = process.env.AI_UPSTREAM_HOST || '127.0.0.1';
const AI_UPSTREAM_PORT = Number(process.env.AI_UPSTREAM_PORT || 8090);
const CAM_UPSTREAM_HOST = process.env.CAM_UPSTREAM_HOST || '127.0.0.1';
const CAM_UPSTREAM_PORT = Number(process.env.CAM_UPSTREAM_PORT || 8554);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const COMPRESSIBLE = new Set([
  '.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.txt',
]);

// --- SUMO Realtime Sync Hub (parity with vite.config.ts) ---
let sseClients = [];
const syncState = {
  config: null,
  lastCommand: null,
  clientsCount: 0,
};

function broadcastSSE(payload) {
  const msg = `data: ${JSON.stringify(payload)}\n\n`;
  sseClients = sseClients.filter((client) => {
    try {
      client.write(msg);
      return true;
    } catch {
      return false;
    }
  });
  syncState.clientsCount = sseClients.length;
}

// Keep SSE connections alive through proxies / Tailscale Funnel
setInterval(() => {
  sseClients = sseClients.filter((client) => {
    try {
      client.write(': ping\n\n');
      return true;
    } catch {
      return false;
    }
  });
  syncState.clientsCount = sseClients.length;
}, 25000).unref();

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function proxyRequest(req, res, targetHost, targetPort, targetPath) {
  const headers = { ...req.headers, host: `${targetHost}:${targetPort}` };
  const proxyReq = http.request(
    {
      hostname: targetHost,
      port: targetPort,
      path: targetPath,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  proxyReq.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(502, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify({ error: 'Upstream service unavailable', target: `${targetHost}:${targetPort}` }));
    } else {
      res.end();
    }
  });

  req.pipe(proxyReq, { end: true });
}

function serveFile(req, res, filePath, isFallback = false) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const relPath = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');

    let cacheControl = 'public, max-age=3600';
    if (isFallback || relPath === 'index.html' || relPath === 'sw.js' || relPath === 'manifest.webmanifest') {
      cacheControl = 'no-cache';
    } else if (relPath.startsWith('assets/')) {
      cacheControl = 'public, max-age=31536000, immutable';
    } else if (relPath.startsWith('media/')) {
      cacheControl = 'public, max-age=604800';
    }

    const totalSize = stat.size;
    const rangeHeader = req.headers.range;

    // Range request handling (essential for MP4 video playback & seeking)
    if (rangeHeader) {
      const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1;

        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
          res.writeHead(416, { 'Content-Range': `bytes */${totalSize}` });
          res.end();
          return;
        }

        const chunkSize = end - start + 1;
        res.writeHead(206, {
          'Content-Type': contentType,
          'Content-Range': `bytes ${start}-${end}/${totalSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunkSize,
          'Cache-Control': cacheControl,
        });

        if (req.method === 'HEAD') {
          res.end();
          return;
        }

        const stream = fs.createReadStream(filePath, { start, end });
        stream.on('error', () => res.destroy());
        stream.pipe(res);
        return;
      }
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    const useGzip = COMPRESSIBLE.has(ext) && totalSize > 1024 && /\bgzip\b/i.test(acceptEncoding);

    const headers = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': cacheControl,
    };

    if (useGzip) {
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      res.writeHead(200, headers);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(filePath);
      const gzip = zlib.createGzip();
      stream.on('error', () => res.destroy());
      gzip.on('error', () => res.destroy());
      stream.pipe(gzip).pipe(res);
      return;
    }

    headers['Content-Length'] = totalSize;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const rawUrl = req.url || '/';
  const parsedUrl = new URL(rawUrl, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const search = parsedUrl.search || '';

  // Healthcheck
  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', clients: sseClients.length }));
    return;
  }

  // CORS preflight for /api/sync/*
  if (pathname.startsWith('/api/sync/') && req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  // Realtime sync SSE & control endpoints
  if (pathname === '/api/sync/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': '*',
    });
    res.write(`data: ${JSON.stringify({ type: 'INIT', state: syncState })}\n\n`);
    sseClients.push(res);
    syncState.clientsCount = sseClients.length;
    broadcastSSE({ type: 'CLIENTS_COUNT', count: sseClients.length });

    req.on('close', () => {
      sseClients = sseClients.filter((c) => c !== res);
      syncState.clientsCount = sseClients.length;
      broadcastSSE({ type: 'CLIENTS_COUNT', count: sseClients.length });
    });
    return;
  }

  if (pathname === '/api/sync/update') {
    if (req.method !== 'POST') {
      res.writeHead(405);
      res.end();
      return;
    }
    try {
      const data = await readJsonBody(req);
      syncState.config = data;
      broadcastSSE({ type: 'CONFIG_UPDATE', config: data });
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify({ success: true, clients: sseClients.length }));
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON' }));
    }
    return;
  }

  if (pathname === '/api/sync/command') {
    if (req.method !== 'POST') {
      res.writeHead(405);
      res.end();
      return;
    }
    try {
      const cmd = await readJsonBody(req);
      syncState.lastCommand = cmd;
      broadcastSSE({ type: 'COMMAND', command: cmd });
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify({ success: true, clients: sseClients.length }));
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON' }));
    }
    return;
  }

  if (pathname === '/api/sync/state') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(JSON.stringify(syncState));
    return;
  }

  // Reverse proxy endpoints matching vite.config.ts
  if (pathname === '/ai-api' || pathname.startsWith('/ai-api/')) {
    const rewritten = pathname.replace(/^\/ai-api/, '') || '/';
    proxyRequest(req, res, AI_UPSTREAM_HOST, AI_UPSTREAM_PORT, rewritten + search);
    return;
  }

  if (pathname === '/cam-api' || pathname.startsWith('/cam-api/')) {
    const rewritten = pathname.replace(/^\/cam-api/, '') || '/';
    proxyRequest(req, res, CAM_UPSTREAM_HOST, CAM_UPSTREAM_PORT, rewritten + search);
    return;
  }

  if (pathname === '/video_feed' || pathname.startsWith('/video_feed/')) {
    proxyRequest(req, res, AI_UPSTREAM_HOST, AI_UPSTREAM_PORT, pathname + search);
    return;
  }

  // Static files + SPA fallback
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end();
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const normalized = path.normalize(decodedPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidate = path.resolve(DIST_DIR, '.' + (normalized.startsWith('/') ? normalized : '/' + normalized));

  if (!candidate.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(candidate, (err, stat) => {
    if (!err && stat.isFile()) {
      serveFile(req, res, candidate, false);
      return;
    }
    if (!err && stat.isDirectory()) {
      const indexInDir = path.join(candidate, 'index.html');
      if (fs.existsSync(indexInDir)) {
        serveFile(req, res, indexInDir, false);
        return;
      }
    }
    // SPA fallback for client-side routes (only if not requesting a missing static asset file)
    if (path.extname(pathname)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    serveFile(req, res, path.join(DIST_DIR, 'index.html'), true);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[cow-monitoring-web] Listening on http://${HOST}:${PORT} (dist: ${DIST_DIR})`);
});
