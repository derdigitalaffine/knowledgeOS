/* Server + Client Hybrid: Monitor */

'use client';

import { useEffect, useState } from 'react';

type AuditEntry = {
  _id: string;
  ts: string;
  category: string;
  level: string;
  message: string;
};

export default function MonitorPage() {
  const [stats, setStats] = useState<{ total?: number }>({});
  const [costs, setCosts] = useState<{ total_cost?: number; tokens?: number }>({});
  const [events, setEvents] = useState<AuditEntry[]>([]);

  useEffect(() => {
    fetch('http://localhost:3001/api/monitor/stats')
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {});
    fetch('http://localhost:3001/api/monitor/costs?period=today')
      .then((r) => r.json())
      .then(setCosts)
      .catch(() => {});

    const es = new EventSource('http://localhost:3001/api/monitor/stream');
    es.addEventListener('audit', (e) => {
      try {
        const data = JSON.parse((e as MessageEvent).data) as AuditEntry[];
        setEvents((prev) => [...data, ...prev].slice(0, 50));
      } catch {
        // ignore
      }
    });
    return () => es.close();
  }, []);

  return (
    <main style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontSize: 22, fontWeight: 800 }}>Monitor</h1>
      <p style={{ marginTop: 6, color: '#94a3b8' }}>
        Live‑Events aus <code>/api/monitor/stream</code> und Statistiken aus <code>/monitor/*</code>.
      </p>

      <section style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <div style={card}>
          <div style={cardTitle}>Audit Entries</div>
          <div style={cardValue}>{stats.total ?? '–'}</div>
        </div>
        <div style={card}>
          <div style={cardTitle}>Kosten heute</div>
          <div style={cardValue}>${(costs.total_cost ?? 0).toFixed(4)}</div>
        </div>
        <div style={card}>
          <div style={cardTitle}>Tokens heute</div>
          <div style={cardValue}>{costs.tokens ?? 0}</div>
        </div>
      </section>

      <section style={{ marginTop: 18 }}>
        <div style={{ color: '#e2e8f0', fontWeight: 700, marginBottom: 8 }}>Live Feed</div>
        <div
          style={{
            borderRadius: 12,
            border: '1px solid rgba(148,163,184,0.25)',
            maxHeight: 400,
            overflow: 'auto',
            fontSize: 12,
          }}
        >
          {events.map((e) => (
            <div
              key={e._id ?? `${e.ts}-${e.message}`}
              style={{
                padding: '6px 10px',
                borderBottom: '1px solid rgba(15,23,42,0.8)',
                display: 'flex',
                gap: 8,
              }}
            >
              <span style={{ color: '#64748b', minWidth: 150 }}>
                {new Date(e.ts).toLocaleTimeString()}
              </span>
              <span style={{ color: '#a5b4fc', minWidth: 80 }}>{e.category}</span>
              <span style={{ color: '#e2e8f0' }}>{e.message}</span>
            </div>
          ))}
          {events.length === 0 && (
            <div style={{ padding: 10, color: '#64748b' }}>Noch keine Events empfangen.</div>
          )}
        </div>
      </section>
    </main>
  );
}

const card: React.CSSProperties = {
  flex: 1,
  borderRadius: 12,
  border: '1px solid rgba(148,163,184,0.25)',
  padding: 10,
};

const cardTitle: React.CSSProperties = { color: '#94a3b8', fontSize: 12 };
const cardValue: React.CSSProperties = { color: '#e2e8f0', fontSize: 18, fontWeight: 700, marginTop: 4 };

