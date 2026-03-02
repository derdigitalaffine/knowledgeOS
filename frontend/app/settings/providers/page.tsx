/* Server Component: Provider Settings */

type Provider = {
  _id: string;
  name: string;
  slug: string;
  base_url: string;
  cost_per_1k_input_tokens?: number;
  avg_latency_ms?: number;
  error_rate?: number;
};

async function fetchProviders(): Promise<Provider[]> {
  const res = await fetch('http://localhost:3001/api/providers', { cache: 'no-store' });
  if (!res.ok) return [];
  return (await res.json()) as Provider[];
}

export default async function ProvidersSettingsPage() {
  const providers = await fetchProviders();

  return (
    <main style={{ padding: 24, maxWidth: 960, margin: '0 auto' }}>
      <h1 style={{ fontSize: 22, fontWeight: 800 }}>Provider Settings</h1>
      <p style={{ marginTop: 6, color: '#94a3b8' }}>
        Daten aus <code>/api/providers</code>. API Keys werden nur verschlüsselt in MongoDB
        gehalten.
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
              <th style={th}>Slug</th>
              <th style={th}>Base URL</th>
              <th style={th}>Cost / 1k</th>
              <th style={th}>Latency</th>
              <th style={th}>Error Rate</th>
            </tr>
          </thead>
          <tbody>
            {providers.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: 12, color: '#64748b' }}>
                  Noch keine Provider. Lege einen via <code>POST /api/providers</code> an.
                </td>
              </tr>
            )}
            {providers.map((p) => (
              <tr key={p._id} style={{ borderTop: '1px solid rgba(15,23,42,0.7)' }}>
                <td style={td}>{p.name}</td>
                <td style={td}>{p.slug}</td>
                <td style={td}>{p.base_url}</td>
                <td style={td}>
                  {p.cost_per_1k_input_tokens != null
                    ? `$${p.cost_per_1k_input_tokens.toFixed(4)}`
                    : '–'}
                </td>
                <td style={td}>{p.avg_latency_ms != null ? `${Math.round(p.avg_latency_ms)} ms` : '–'}</td>
                <td style={td}>{p.error_rate != null ? `${(p.error_rate * 100).toFixed(1)}%` : '–'}</td>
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

