import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';

function tailscaleBannerPlugin() {
  return {
    name: 'tailscale-public-banner',
    configureServer(server: any) {
      const origPrintUrls = server.printUrls.bind(server);
      server.printUrls = () => {
        origPrintUrls();
        try {
          const raw = execSync('tailscale funnel status --json', {
            encoding: 'utf-8',
            stdio: ['ignore', 'pipe', 'ignore'],
            timeout: 2500,
          });
          const cfg = JSON.parse(raw);
          const allowFunnel = cfg?.AllowFunnel || {};
          const web = cfg?.Web || {};
          const publicHosts = Object.keys(allowFunnel).filter((host) => {
            if (!allowFunnel[host]) return false;
            const proxy = web?.[host]?.Handlers?.['/']?.Proxy || '';
            return /:5174(\b|\/)/.test(proxy);
          });
          const targetHost = publicHosts[0];
          if (targetHost) {
            const cleanHost = targetHost.replace(/:443$/, '');
            const url = `https://${cleanHost}/`;
            console.log(`  \x1b[32m➜\x1b[0m  \x1b[1mPublic:\x1b[0m  \x1b[36m${url}\x1b[0m`);
            console.log(`  \x1b[32m➜\x1b[0m  \x1b[1mAdmin:\x1b[0m   \x1b[33m${url}?admin=1\x1b[0m`);
          }
        } catch {
          // Tailscale not available or funnel off; skip silently
        }
      };
    },
  };
}

function sumoRealtimeSyncPlugin() {
  let clients: any[] = [];
  const currentState: { config: any; lastCommand: any; clientsCount: number } = {
    config: null,
    lastCommand: null,
    clientsCount: 0,
  };

  return {
    name: 'sumo-realtime-sync-hub',
    configureServer(server: any) {
      server.middlewares.use('/api/sync/events', (req: any, res: any) => {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*',
        });
        res.write(`data: ${JSON.stringify({ type: 'INIT', state: currentState })}\n\n`);
        clients.push(res);
        currentState.clientsCount = clients.length;

        const countMsg = `data: ${JSON.stringify({ type: 'CLIENTS_COUNT', count: clients.length })}\n\n`;
        clients.forEach((c) => {
          try { c.write(countMsg); } catch (e) {}
        });

        req.on('close', () => {
          clients = clients.filter((c) => c !== res);
          currentState.clientsCount = clients.length;
          const updatedMsg = `data: ${JSON.stringify({ type: 'CLIENTS_COUNT', count: clients.length })}\n\n`;
          clients.forEach((c) => {
            try { c.write(updatedMsg); } catch (e) {}
          });
        });
      });

      server.middlewares.use('/api/sync/update', (req: any, res: any) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk: any) => { body += chunk; });
          req.on('end', () => {
            try {
              const data = JSON.parse(body);
              currentState.config = data;
              const msg = `data: ${JSON.stringify({ type: 'CONFIG_UPDATE', config: data })}\n\n`;
              clients.forEach((c) => {
                try { c.write(msg); } catch (e) {}
              });
              res.writeHead(200, {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
              });
              res.end(JSON.stringify({ success: true, clients: clients.length }));
            } catch (e) {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Invalid JSON' }));
            }
          });
          return;
        }
        res.writeHead(405);
        res.end();
      });

      server.middlewares.use('/api/sync/command', (req: any, res: any) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk: any) => { body += chunk; });
          req.on('end', () => {
            try {
              const cmd = JSON.parse(body);
              currentState.lastCommand = cmd;
              const msg = `data: ${JSON.stringify({ type: 'COMMAND', command: cmd })}\n\n`;
              clients.forEach((c) => {
                try { c.write(msg); } catch (e) {}
              });
              res.writeHead(200, {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
              });
              res.end(JSON.stringify({ success: true, clients: clients.length }));
            } catch (e) {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Invalid JSON' }));
            }
          });
          return;
        }
        res.writeHead(405);
        res.end();
      });

      server.middlewares.use('/api/sync/state', (req: any, res: any) => {
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(JSON.stringify(currentState));
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    sumoRealtimeSyncPlugin(),
    tailscaleBannerPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: [
        'favicon.ico',
        'favicon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png'
      ],
      manifest: {
        name: 'SUMO ROBOTIC · Intelligent Farm Command & Control Center (IOC)',
        short_name: 'Cow IOC',
        description: 'Hệ thống điều hành và giám sát thị giác AI đàn bò sữa TH True Milk',
        theme_color: '#080a0f',
        background_color: '#080a0f',
        display: 'standalone',
        orientation: 'any',
        scope: '/',
        start_url: '/',
        id: '/',
        categories: ['business', 'productivity', 'utilities'],
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ],
        shortcuts: [
          {
            name: 'Chuồng Nuôi & Vắt Sữa',
            short_name: 'Mặt Bằng 2D/3D',
            description: 'Mở sơ đồ mặt bằng 2D/3D chuồng nuôi và trạm vắt sữa',
            url: '/',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }]
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      },
      devOptions: {
        enabled: false,
        type: 'module'
      }
    })
  ],
  server: {
    port: 5174,
    host: true,
    allowedHosts: true,
    proxy: {
      '/ai-api': {
        target: 'http://127.0.0.1:8090',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/ai-api/, ''),
      },
      '/cam-api': {
        target: 'http://127.0.0.1:8554',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/cam-api/, ''),
      },
      '/video_feed': {
        target: 'http://127.0.0.1:8090',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 5174,
    host: true,
    allowedHosts: true,
    proxy: {
      '/ai-api': {
        target: 'http://127.0.0.1:8090',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/ai-api/, ''),
      },
      '/cam-api': {
        target: 'http://127.0.0.1:8554',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/cam-api/, ''),
      },
      '/video_feed': {
        target: 'http://127.0.0.1:8090',
        changeOrigin: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-icons': ['lucide-react'],
          'vendor-motion': ['framer-motion'],
        },
      },
    },
  },
});
