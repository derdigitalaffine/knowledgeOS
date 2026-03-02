# Architektur

## Zielbild

KnowledgeOS trennt klar zwischen:

- **Steuerungsebene** (Orchestrator API)
- **Asynchroner Verarbeitungsebene** (Worker über BullMQ)
- **Persistenz** (MongoDB)
- **Queue/Transport** (Redis)
- **Darstellungsebene** (Next.js Frontend)

Die Architektur ist auf Skalierung und Austauschbarkeit ausgelegt: neue Skills, neue Provider und neue Prompt-Versionen können ohne Umbau der Basiskomponenten integriert werden.

## Komponenten im Detail

### Frontend (`frontend/`)

- Next.js 14 App Router
- Liefert Operator-Ansichten für:
  - Entities
  - Entity-Details
  - Provider-Settings
  - Monitoring
  - Graph-Visualisierung
- Spricht die Orchestrator-API direkt via HTTP an

### Orchestrator (`orchestrator/src/index.ts`)

- Express-API mit folgenden Verantwortlichkeiten:
  - Health-Check
  - CRUD-Endpunkte
  - Ingest-Endpunkte
  - Monitoring-Endpunkte
  - Registrierung von API-Routen
- Führt beim Start aus:
  - Mongo-Verbindung
  - Index-Setup
  - Initial-Seeding (Entity-Typen, Routing-Regeln, Prompts, Skills)

### Worker (`orchestrator/src/worker.ts`)

- Startet BullMQ-Worker für:
  - `skill-queue`
  - `compression-queue`
  - `tuning-queue`
- Kapselt Hintergrundarbeiten vom API-Prozess ab

### Redis

- Job-Transport für BullMQ
- Entkoppelt API-Latenz von Verarbeitungsdauer

### MongoDB

- Persistiert sowohl operative als auch lernbezogene Daten:
  - Entitäten
  - Chunks
  - Prompt-Versionen
  - Audit-Einträge
  - Provider und Routing

## Datenfluss: Datei-Ingest bis Extraktion

1. Client sendet `POST /api/ingest/file` (multipart).
2. Orchestrator speichert Datei im Upload-Verzeichnis.
3. Orchestrator legt (optional) neue Entität an.
4. Orchestrator enqueued `skill`-Job (`skill_slug = file`).
5. Worker verarbeitet Job und ruft Skill aus Registry auf.
6. Skill erzeugt Chunks (`type: "chunk"` Events).
7. Für jeden Chunk:
   - Chunk wird in `knowledge_chunks` gespeichert.
   - Audit-Log-Eintrag wird geschrieben.
   - `Extractor.extractChunk` versucht strukturierte LLM-Extraktion.
8. Extraktion schreibt:
   - `extracted_fields`, `keywords`, `extraction_confidence` in Chunk
   - gemergte Felder inkl. History in Entität
9. Job wird auf `done` gesetzt.

## Skill-System

### Registry-Ansatz

`SkillRegistry` instanziiert beim Start alle Skills und mappt sie per `slug`.

### Skill-Vertrag (BaseSkill)

Jeder Skill implementiert:

- `slug`
- `displayName`
- `configSchema`
- `validate(config)`
- `estimateCost(config)`
- `execute(context)` als `AsyncGenerator<SkillEvent>`

### Skill-Reifegrad

- Produktiv nutzbar:
  - `file`
  - `rss` (mit externem Feed-Zugriff)
- Aktuell als Platzhalter:
  - `imap`
  - `playwright`
  - `rest-api`
  - `linkedin`
  - `messaging`

## Prompt- und Routing-Architektur

### PromptEngine

- Lädt aktive Prompt-Version je `task_type` aus MongoDB.
- Rendert Template-Platzhalter (`{{VAR}}`).
- Führt OpenAI-kompatiblen Chat-Request mit `response_format: json_object` aus.
- Schreibt Audit-Eintrag pro Run.

### ModelRouter

- Lädt Routing-Regel je Task-Type.
- Wählt Modell über:
  - `primary_model` oder
  - gewichteten Rotationspool
- Lädt Provider + API-Key (verschlüsselt gespeichert oder ENV-Fallback).
- Erstellt OpenAI-kompatiblen Client gegen Provider-`base_url`.

## Monitoring-Architektur

- `audit_log` ist zentrale Telemetriequelle.
- `GET /api/monitor/stream` liefert SSE-Events im Polling-Takt.
- `GET /api/monitor/stats` und `/costs` liefern Aggregationen.

## Skalierungsaspekte

### Horizontal

- Worker-Replikate können erhöht werden (`docker-compose.yml` nutzt aktuell `replicas: 2`).
- API bleibt stateless, solange Upload-Storage und Datenbank konsistent verfügbar sind.

### Engpässe (aktuell)

- Kein dediziertes Rate-Limit auf API-Ebene
- Keine Dead-Letter-Queue-Konfiguration
- Chunking und Extraktion sind noch vereinfacht
- Kein formelles Retry-/Backoff-Management für alle Fehlerfälle

## Sicherheitsaspekte auf Architektur-Ebene

- API-Schlüssel-Verschlüsselung via AES-256-GCM
- Mongo TTL-Index auf `audit_log` (90 Tage)
- Fehlende Features, die für Produktion ergänzt werden sollten:
  - AuthN/AuthZ für API
  - CORS-Whitelist
  - Secret-Management via Vault/KMS statt Klartext-ENV
  - Signierte Artefakte und Supply-Chain-Checks
