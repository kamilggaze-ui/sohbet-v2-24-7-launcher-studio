import fs from 'fs';
import http from 'http';
import path from 'path';
import express from 'express';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const BOOT_VERSION = String(Date.now());

function getLatestSrcMtime(dir: string): number {
  let latest = 0;
  if (!fs.existsSync(dir)) return Date.now();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      latest = Math.max(latest, getLatestSrcMtime(full));
    } else {
      latest = Math.max(latest, fs.statSync(full).mtimeMs);
    }
  }
  return latest;
}

const DEFAULT_SHARED_URL =
  'https://ais-pre-7swxgig33o4xqdlx22yfox-1023560755140.europe-west2.run.app';

function getSharedUrl(): string {
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && appUrl.includes('ais-dev-')) {
    return appUrl.replace('://ais-dev-', '://ais-pre-');
  }
  if (appUrl && appUrl.includes('ais-pre-')) {
    return appUrl;
  }
  return DEFAULT_SHARED_URL;
}

async function startServer(): Promise<void> {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      app: 'Sohbet v3',
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  app.get('/api/shared-status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const host = req.get('host') || '';
    const sharedUrl = getSharedUrl();

    if (host.includes('ais-pre-')) {
      res.json({ live: true, status: 200, sharedUrl });
      return;
    }

    try {
      const response = await fetch(sharedUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(3500),
      });
      const live = response.status !== 404 && response.status < 500;
      res.json({ live, status: response.status, sharedUrl });
    } catch {
      res.json({ live: false, status: 0, sharedUrl });
    }
  });

  app.get('/version.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    if (IS_PROD) {
      const distVersionPath = path.resolve(process.cwd(), 'dist', 'version.json');
      if (fs.existsSync(distVersionPath)) {
        res.sendFile(distVersionPath);
        return;
      }
      res.json({ version: BOOT_VERSION });
      return;
    }
    const srcDir = path.resolve(process.cwd(), 'src');
    const version = String(Math.floor(getLatestSrcMtime(srcDir)));
    res.json({ version });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));

  if (!IS_PROD || !hasDistBuild) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Sohbet v3 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Sohbet v3 server:', err);
  process.exit(1);
});
