/* Server Component: Entities List */

type Entity = {
  _id: string;
  name: string;
  entity_type_slug: string;
  updated_at?: string;
};

async function fetchEntities(): Promise<Entity[]> {
  const res = await fetch('http://localhost:3001/api/entities?limit=50', {
    // im echten Betrieb besser: NEXT_PUBLIC_API_URL verwenden
    cache: 'no-store',
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { items: Entity[] };
  return data.items ?? [];
}

export default async function EntitiesPage() {
  const entities = await fetchEntities();

  return (
    <main style={{ padding: 24, maxWidth: 960, margin: '0 auto' }}>
      <h1 style={{ fontSize: 22, fontWeight: 800 }}>Entities</h1>
      <p style={{ marginTop: 6, color: '#94a3b8' }}>
        Übersicht aller Entitäten aus <code>/api/entities</code>.
      </p>

      <div
        style={{
          marginTop: 16,
          borderRadius: 12,
          border: '1px solid rgba(148,163,184,0.25)',
          overflow: 'hidden',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead style={{ background: '#020617', color: '#cbd5e1' }}>
            <tr>
              <th style={th}>Name</th>
              <th style={th}>Typ</th>
              <th style={th}>Zuletzt aktualisiert</th>
            </tr>
          </thead>
          <tbody>
            {entities.length === 0 && (
              <tr>
                <td colSpan={3} style={{ padding: 12, color: '#64748b' }}>
                  Noch keine Entities vorhanden. Erzeuge eine via <code>/api/entities</code> oder
                  File Ingest.
                </td>
              </tr>
            )}
            {entities.map((e) => (
              <tr key={e._id} style={{ borderTop: '1px solid rgba(15,23,42,0.7)' }}>
                <td style={td}>{e.name}</td>
                <td style={td}>{e.entity_type_slug}</td>
                <td style={td}>{e.updated_at ?? '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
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

