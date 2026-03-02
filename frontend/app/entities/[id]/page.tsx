'use client';

import { useEffect, useState } from 'react';

type EntityFieldValue = {
  value: unknown;
  confidence: number;
  last_updated?: string;
};

type Relationship = {
  relationship_type: string;
  confidence: number;
  target_entity_id: string;
};

type Entity = {
  _id: string;
  name: string;
  entity_type_slug: string;
  knowledge_digest: string;
  confidence: number;
  keywords: string[];
  fields: Record<string, EntityFieldValue>;
  relationships: Relationship[];
};

type Chunk = {
  _id: string;
  created_at?: string;
  source?: { skill_slug: string; file_path?: string; url?: string };
  extraction_confidence?: number;
};

async function fetchEntity(id: string): Promise<Entity | null> {
  const res = await fetch(`http://localhost:3001/api/entities/${id}`);
  if (!res.ok) return null;
  return (await res.json()) as Entity;
}

async function fetchChunks(id: string): Promise<Chunk[]> {
  const res = await fetch(`http://localhost:3001/api/entities/${id}/chunks?limit=50`);
  if (!res.ok) return [];
  const data = (await res.json()) as { items: Chunk[] };
  return data.items ?? [];
}

export default function EntityDetailPage({ params }: { params: { id: string } }) {
  const [entity, setEntity] = useState<Entity | null>(null);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [tab, setTab] = useState<'overview' | 'sources' | 'relations'>('overview');

  useEffect(() => {
    fetchEntity(params.id).then(setEntity).catch(() => setEntity(null));
    fetchChunks(params.id).then(setChunks).catch(() => setChunks([]));
  }, [params.id]);

  if (!entity) {
    return (
      <main style={{ padding: 24 }}>
        <p style={{ color: '#94a3b8' }}>Lade Entity‑Details…</p>
      </main>
    );
  }

  const fieldEntries = Object.entries(entity.fields ?? {});

  return (
    <main style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800 }}>
        {entity.name}{' '}
        <span
          style={{
            fontSize: 12,
            padding: '2px 8px',
            borderRadius: 999,
            border: '1px solid rgba(148,163,184,0.4)',
            marginLeft: 8,
            color: '#a5b4fc',
          }}
        >
          {entity.entity_type_slug}
        </span>
      </h1>
      <p style={{ marginTop: 4, color: '#94a3b8', fontSize: 13 }}>
        Konfidenz: {(entity.confidence * 100).toFixed(1)}% · Keywords:{' '}
        {entity.keywords?.length ? entity.keywords.join(', ') : '–'}
      </p>

      <section
        style={{
          marginTop: 16,
          borderRadius: 12,
          border: '1px solid rgba(148,163,184,0.25)',
          padding: 12,
        }}
      >
        <div style={{ color: '#64748b', fontSize: 12, marginBottom: 4 }}>Knowledge Digest</div>
        <div style={{ color: '#e2e8f0', fontSize: 13, whiteSpace: 'pre-wrap' }}>
          {entity.knowledge_digest || 'Noch kein Digest vorhanden.'}
        </div>
      </section>

      <div style={{ marginTop: 18, display: 'flex', gap: 8, fontSize: 13 }}>
        <TabButton active={tab === 'overview'} onClick={() => setTab('overview')}>
          Übersicht
        </TabButton>
        <TabButton active={tab === 'sources'} onClick={() => setTab('sources')}>
          Sources &amp; Chunks
        </TabButton>
        <TabButton active={tab === 'relations'} onClick={() => setTab('relations')}>
          Beziehungen
        </TabButton>
      </div>

      {tab === 'overview' && (
        <section
          style={{
            marginTop: 12,
            borderRadius: 12,
            border: '1px solid rgba(148,163,184,0.25)',
            overflow: 'hidden',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead style={{ background: '#020617', color: '#cbd5e1' }}>
              <tr>
                <th style={th}>Feld</th>
                <th style={th}>Wert</th>
                <th style={th}>Konfidenz</th>
              </tr>
            </thead>
            <tbody>
              {fieldEntries.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ padding: 12, color: '#64748b' }}>
                    Noch keine strukturierten Felder extrahiert.
                  </td>
                </tr>
              )}
              {fieldEntries.map(([name, f]) => (
                <tr key={name} style={{ borderTop: '1px solid rgba(15,23,42,0.7)' }}>
                  <td style={td}>{name}</td>
                  <td style={td}>{String(f.value)}</td>
                  <td style={td}>{(f.confidence * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === 'sources' && (
        <section
          style={{
            marginTop: 12,
            borderRadius: 12,
            border: '1px solid rgba(148,163,184,0.25)',
            overflow: 'hidden',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead style={{ background: '#020617', color: '#cbd5e1' }}>
              <tr>
                <th style={th}>Erstellt</th>
                <th style={th}>Skill</th>
                <th style={th}>Quelle</th>
                <th style={th}>Konfidenz</th>
              </tr>
            </thead>
            <tbody>
              {chunks.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: 12, color: '#64748b' }}>
                    Noch keine Chunks vorhanden.
                  </td>
                </tr>
              )}
              {chunks.map((c) => (
                <tr key={c._id} style={{ borderTop: '1px solid rgba(15,23,42,0.7)' }}>
                  <td style={td}>{c.created_at ?? '–'}</td>
                  <td style={td}>{c.source?.skill_slug ?? '–'}</td>
                  <td style={td}>{c.source?.file_path ?? c.source?.url ?? '–'}</td>
                  <td style={td}>
                    {c.extraction_confidence != null
                      ? `${(c.extraction_confidence * 100).toFixed(1)}%`
                      : '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === 'relations' && (
        <section
          style={{
            marginTop: 12,
            borderRadius: 12,
            border: '1px solid rgba(148,163,184,0.25)',
            overflow: 'hidden',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead style={{ background: '#020617', color: '#cbd5e1' }}>
              <tr>
                <th style={th}>Typ</th>
                <th style={th}>Ziel‑Entity ID</th>
                <th style={th}>Konfidenz</th>
              </tr>
            </thead>
            <tbody>
              {entity.relationships?.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ padding: 12, color: '#64748b' }}>
                    Noch keine Beziehungen erkannt.
                  </td>
                </tr>
              )}
              {entity.relationships?.map((r, idx) => (
                <tr key={`${r.target_entity_id}-${idx}`} style={{ borderTop: '1px solid rgba(15,23,42,0.7)' }}>
                  <td style={td}>{r.relationship_type}</td>
                  <td style={td}>{r.target_entity_id}</td>
                  <td style={td}>{(r.confidence * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}

function TabButton(props: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      style={{
        padding: '6px 10px',
        borderRadius: 999,
        border: '1px solid rgba(148,163,184,0.35)',
        background: props.active ? '#1f2937' : 'transparent',
        color: props.active ? '#e5e7eb' : '#9ca3af',
        cursor: 'pointer',
      }}
    >
      {props.children}
    </button>
  );
}

const th: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 10px',
  fontWeight: 600,
  borderBottom: '1px solid rgba(30,41,59,0.8)',
};

const td: React.CSSProperties = {
  padding: '8px 10px',
  color: '#e2e8f0',
};

