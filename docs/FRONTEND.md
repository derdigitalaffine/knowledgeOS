# Frontend Dokumentation

## Technologie

- Next.js 14 (App Router)
- React 18
- TypeScript
- TailwindCSS (Basis eingebunden, UI aktuell größtenteils mit Inline-Styles)

## Start lokal

```bash
cd frontend
npm install
npm run dev
```

Standard:
- Dev-Server unter `http://localhost:3000`

## Seitenübersicht

### `/` (Home)

- Einstieg und Quicklinks zu API-Endpunkten
- enthält Beispiel-`curl`-Snippets
- dient primär als Operator-Startseite

### `/entities`

- serverseitige Liste von Entitäten (`GET /api/entities?limit=50`)
- tabellarische Übersicht: Name, Typ, Update-Zeitpunkt

### `/entities/[id]`

- clientseitige Detailansicht
- lädt:
  - Entität (`GET /api/entities/:id`)
  - Chunks (`GET /api/entities/:id/chunks?limit=50`)
- Tabs:
  - Übersicht (extrahierte Felder + Konfidenz)
  - Sources & Chunks
  - Beziehungen

### `/settings/providers`

- serverseitige Übersicht von Providern (`GET /api/providers`)
- zeigt Betriebs-/Kostenmetadaten in Tabelle

### `/monitor`

- lädt Kennzahlen:
  - `GET /api/monitor/stats`
  - `GET /api/monitor/costs?period=today`
- öffnet SSE-Verbindung:
  - `GET /api/monitor/stream`
- zeigt Live-Feed der letzten Events

### `/graph`

- einfache statische SVG-Visualisierung
- Entitäten als Kreise, Größe abhängig von `chunk_count`
- kein echtes Force-Directed Layout (bewusst vereinfacht)

## Datenzugriff

Aktueller Stand:
- Mehrere Komponenten verwenden feste API-URL `http://localhost:3001`
- `NEXT_PUBLIC_API_URL` ist im Compose gesetzt, wird aber nicht konsistent genutzt

Empfehlung:
- zentrale API-Helper-Funktion einführen
- Base-URL über ENV in allen Fetches verwenden

## Rendering-Modi

- Mischung aus Server Components und Client Components
- für dynamische Daten oft `cache: "no-store"`
- Client-Komponenten für interaktive Bereiche (z. B. Tabs, SSE)

## Styling-Strategie

Aktueller Stand:
- pragmatischer Inline-Style Ansatz
- Tailwind nur basismäßig vorbereitet

Mögliche Weiterentwicklung:
- komponentenbasiertes Design-System
- konsistentes Theme (Farben, Typografie, Abstände)
- mobile Optimierungen, A11y und Keyboard-Navigation

## Risiken und technische Schulden

- fehlende zentralisierte API-Fehlerbehandlung
- harte URL-Strings erschweren Deployment in anderen Umgebungen
- kaum UI-Tests/E2E-Tests

## Empfohlene nächste Schritte

1. API-Client zentralisieren (`lib/api.ts`).
2. `NEXT_PUBLIC_API_URL` überall anwenden.
3. Error/Loading-States standardisieren.
4. Accessibility-Checks (Semantik, Kontrast, Fokus).
5. Smoke-Tests mit Playwright einführen.
