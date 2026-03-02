'use client';

import { useEffect, useState } from 'react';

type Entity = {
  _id: string;
  name: string;
  entity_type_slug: string;
  chunk_count?: number;
};

async function fetchEntities(): Promise<Entity[]> {
  const res = await fetch('http://localhost:3001/api/entities?limit=100');
  if (!res.ok) return [];
  const data = (await res.json()) as { items: Entity[] };
  return data.items ?? [];
}

export default function GraphPage() {
  const [entities, setEntities] = useState<Entity[]>([]);

  useEffect(() => {
    fetchEntities().then(setEntities).catch(() => setEntities([]));
  }, []);

  const width = 900;
  const height = 520;

  const radius = (e: Entity) => {
    const base = 6;
    const extra = Math.min(14, (e.chunk_count ?? 0) * 2);
    return base + extra;
  };

  return (
    <main style={{ padding: 24, maxWidth: width, margin: '0 auto' }}>
      <h1 style={{ fontSize: 22, fontWeight: 800 }}>Knowledge Graph (vereinfacht)</h1>
      <p style={{ marginTop: 6, color: '#94a3b8', fontSize: 13 }}>
        Kreise repräsentieren Entities; Größe ≈ Chunk‑Anzahl. Dies ist eine einfache statische
        Darstellung – für echte Force‑Layouts kann später D3 eingesetzt werden.
      </p>

      <svg
        width={width}
        height={height}
        style={{
          marginTop: 16,
          borderRadius: 16,
          border: '1px solid rgba(148,163,184,0.35)',
          background: '#020617',
        }}
      >
        {entities.map((e, idx) => {
          const angle = (idx / Math.max(1, entities.length)) * Math.PI * 2;
          const cx = width / 2 + Math.cos(angle) * 180;
          const cy = height / 2 + Math.sin(angle) * 180;
          const r = radius(e);
          const color =
            e.entity_type_slug === 'person'
              ? '#6366f1'
              : e.entity_type_slug === 'company'
              ? '#10b981'
              : '#f97316';

          return (
            <g key={e._id}>
              <circle cx={cx} cy={cy} r={r} fill={color} fillOpacity={0.9} />
              <text
                x={cx}
                y={cy + r + 12}
                textAnchor="middle"
                fill="#e5e7eb"
                fontSize={10}
              >
                {e.name}
              </text>
            </g>
          );
        })}
      </svg>
    </main>
  );
}

