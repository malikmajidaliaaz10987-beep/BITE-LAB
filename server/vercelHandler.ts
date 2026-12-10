import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createApiRouter } from './app.ts';

const app = express();
app.set('trust proxy', 1);

// Normalize Vercel rewrite paths so both original req.url and rewritten
// /api/index?__vercel_path=... resolve cleanly inside Express.
app.use((req: Request, _res: Response, next: NextFunction) => {
  const rawUrl = req.url || '/';
  const qIdx = rawUrl.indexOf('?');
  const pathname = qIdx >= 0 ? rawUrl.slice(0, qIdx) : rawUrl;
  const searchParams = new URLSearchParams(
    qIdx >= 0 ? rawUrl.slice(qIdx + 1) : '',
  );
  const rewrittenSubpath = searchParams.get('__vercel_path');

  if (
    pathname === '/api/index' ||
    pathname === '/api/index.mjs' ||
    pathname === '/api/index.js' ||
    pathname === '/index'
  ) {
    searchParams.delete('__vercel_path');
    const cleanSub = rewrittenSubpath
      ? rewrittenSubpath.replace(/^\/+/, '')
      : '';
    const qs = searchParams.toString();
    req.url = `/api${cleanSub ? `/${cleanSub}` : ''}${qs ? `?${qs}` : ''}`;
  } else if (rewrittenSubpath !== null) {
    searchParams.delete('__vercel_path');
    const qs = searchParams.toString();
    req.url = `${pathname}${qs ? `?${qs}` : ''}`;
  }

  next();
});

const apiRouter = createApiRouter();
app.use('/api', apiRouter);
app.use('/', apiRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message =
    err instanceof Error ? err.message : 'Unexpected server error.';
  if (!res.headersSent) {
    res.status(500).json({ error: message });
  }
});

export default app;
