import type { Router, Request, Response } from 'express';
import { getDb } from '../db/client';
import type { AuditEntry } from '../types';

export function registerMonitorRoutes(r: Router): void {
  const db = getDb();
  const audit = db.collection<AuditEntry>('audit_log');

  r.get('/monitor/stream', async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const send = (event: string, data: unknown) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    send('init', { ok: true });

    let lastTs: Date | null = null;
    const interval = setInterval(async () => {
      const query: any = lastTs ? { ts: { $gt: lastTs } } : {};
      const rows = await audit.find(query).sort({ ts: 1 }).limit(50).toArray();
      if (rows.length) {
        lastTs = rows[rows.length - 1].ts;
        send('audit', rows);
      }
    }, 2000);

    req.on('close', () => {
      clearInterval(interval);
    });
  });

  r.get('/monitor/stats', async (_req: Request, res: Response) => {
    const total = await audit.countDocuments({});
    res.json({ total });
  });

  r.get('/monitor/costs', async (req: Request, res: Response) => {
    const period = (req.query.period as string) ?? 'today';
    const now = new Date();
    const from =
      period === 'week'
        ? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        : new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const agg = await audit
      .aggregate([
        { $match: { ts: { $gte: from } } },
        { $group: { _id: null, total_cost: { $sum: '$cost_usd' }, tokens: { $sum: '$tokens_used' } } }
      ])
      .toArray();
    const row: any = agg[0] ?? { total_cost: 0, tokens: 0 };
    res.json({ period, total_cost: row.total_cost ?? 0, tokens: row.tokens ?? 0 });
  });
}

