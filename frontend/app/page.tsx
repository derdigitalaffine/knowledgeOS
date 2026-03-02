export default function HomePage() {
  return (
    <main style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: -0.2 }}>🧠 KnowledgeOS</h1>
      <p style={{ marginTop: 8, color: '#94a3b8' }}>
        Foundation + Ingest→Queue→Worker→Chunk→LLM-Extraktion ist aktiv. Nutze die Links unten, um den Masterplan-Flow zu testen.
      </p>

      <section style={{ marginTop: 18, display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr' }}>
        <a href="http://localhost:3001/health" style={cardStyle}>
          <div style={cardTitle}>API Health</div>
          <div style={cardText}>`/health` prüfen</div>
        </a>
        <a href="http://localhost:3001/api/monitor/stats" style={cardStyle}>
          <div style={cardTitle}>Monitor Stats</div>
          <div style={cardText}>Audit-Log Zähler</div>
        </a>
        <a href="http://localhost:3001/api/providers" style={cardStyle}>
          <div style={cardTitle}>Providers</div>
          <div style={cardText}>Provider CRUD JSON</div>
        </a>
        <a href="http://localhost:3001/api/entities" style={cardStyle}>
          <div style={cardTitle}>Entities</div>
          <div style={cardText}>Entities Liste JSON</div>
        </a>
      </section>

      <section style={{ marginTop: 18 }}>
        <div style={{ color: '#e2e8f0', fontWeight: 700 }}>Quick Test (curl)</div>
        <pre style={preStyle}>
{`# 1) Entity anlegen
curl -X POST http://localhost:3001/api/entities \\
  -H 'content-type: application/json' \\
  -d '{"name":"Test Dokument","entity_type_slug":"document"}'

# 2) Datei ingest (multipart) -> erzeugt Job -> Chunks -> Extraktion
curl -X POST http://localhost:3001/api/ingest/file \\
  -F "file=@/path/to/file.txt"`}
        </pre>
      </section>
    </main>
  );
}

const cardStyle: React.CSSProperties = {
  display: 'block',
  padding: 14,
  borderRadius: 12,
  border: '1px solid rgba(255,255,255,0.08)',
  background: '#12121a',
  textDecoration: 'none'
};

const cardTitle: React.CSSProperties = { color: '#f1f5f9', fontWeight: 800 };
const cardText: React.CSSProperties = { color: '#94a3b8', marginTop: 6, fontSize: 13 };
const preStyle: React.CSSProperties = {
  marginTop: 10,
  padding: 12,
  background: '#0b0b12',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 12,
  color: '#cbd5e1',
  overflow: 'auto',
  fontSize: 12,
  lineHeight: 1.45
};

