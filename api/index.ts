import type { Request, Response } from 'express';
import { createApiApp } from '../server.ts';

const app = createApiApp();

export default function handler(req: Request, res: Response) {
  // Always normalize rewritten Vercel /api/* requests back to /api/<segments> with original query params
  if (req.url) {
    const parsed = new URL(req.url, 'http://localhost');
    const forwardedPath = parsed.searchParams.get('__vercel_path');
    if (forwardedPath !== null) {
      parsed.searchParams.delete('__vercel_path');
      const remainingQuery = parsed.searchParams.toString();
      req.url = `/api/${forwardedPath.replace(/^\/+/, '')}${remainingQuery ? `?${remainingQuery}` : ''}`;
    } else if (!parsed.pathname.startsWith('/api')) {
      req.url = `/api${parsed.pathname.startsWith('/') ? '' : '/'}${parsed.pathname}${parsed.search}`;
    }
  }

  return app(req, res);
}
