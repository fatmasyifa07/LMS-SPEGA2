import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import db, { initDatabase } from './server/db.ts';
import { ensureSchoolProductionSetup, seedDatabaseIfEmpty } from './server/seed.ts';
import apiRoutes from './server/routes.ts';

async function startServer() {
  initDatabase();
  seedDatabaseIfEmpty();
  ensureSchoolProductionSetup();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // Lightweight security headers safe for iframe & production hosting
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Healthcheck (verifies SQLite readiness)
  app.get('/api/health', (_req, res) => {
    try {
      db.prepare('SELECT 1 as ok').get();
      res.json({
        status: 'ok',
        database: 'connected',
        school: 'UPT SMPN 2 Gandusari',
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({ status: 'error', database: 'unavailable' });
    }
  });

  // Mount API routes
  app.use('/api', apiRoutes);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use('/api/*', (_req, res) => {
      res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
    });

    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { maxAge: '1d' }));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`UPT SMPN 2 Gandusari LMS berjalan di http://0.0.0.0:${port}`);
  });

  const shutdown = () => {
    server.close(() => {
      try {
        db.close();
      } catch {
        // ignore already closed
      }
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Gagal memulai server LMS:', err);
  process.exit(1);
});
