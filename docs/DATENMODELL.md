# Datenmodell

Diese Datei beschreibt die wichtigsten MongoDB-Collections und deren Rolle im System.

## `entity_types`

Definiert Schemas für Entitätstypen (z. B. `person`, `company`).

Wichtige Felder:
- `slug`
- `display_name`
- `fields` (Schema mit Felddefinitionen)
- `required_fields`
- `auto_discovered_fields`
- `schema_version`

Seed enthält initial:
- `person`
- `company`

## `entities`

Zentrale Wissensobjekte.

Wichtige Felder:
- `entity_type_slug`
- `name`
- `fields` (strukturierte extrahierte Werte inkl. Konfidenz + Historie)
- `knowledge_digest`
- `relationships`
- `chunk_count`, `source_count`
- `last_crawled_at`, `next_crawl_at`

Beispiel (verkürzt):

```json
{
  "_id": "ObjectId(...)",
  "entity_type_slug": "company",
  "name": "ACME GmbH",
  "fields": {
    "website": {
      "value": "https://acme.example",
      "confidence": 0.95,
      "history": []
    }
  },
  "knowledge_digest": "Kurzfassung ...",
  "confidence": 0.87
}
```

## `knowledge_chunks`

Roh- und Zwischenwissen pro Quelle und Entität.

Wichtige Felder:
- `entity_id`
- `content_raw`
- `content_compressed`
- `source` (Skill, URL/Dateipfad, Zeitstempel)
- `extracted_fields`
- `keywords`
- `extraction_confidence`
- `compressed`, `compressed_into`

Aktuell wird `embedding` als leeres Array geführt; Embedding-Pipeline ist vorbereitet, aber noch nicht vollständig implementiert.

## `providers`

LLM-Provider-Konfiguration.

Wichtige Felder:
- `slug`, `name`, `base_url`
- `api_key_encrypted`
- `is_active`
- `capabilities`
- `models`
- `rate_limits`
- Kosten-/Latenz-/Fehler-Metadaten

Hinweis:
- API-Key kann verschlüsselt gespeichert oder zur Laufzeit über ENV bereitgestellt werden (`PROVIDER_<SLUG>_API_KEY`).

## `model_routing`

Routing-Regeln je `task_type`.

Wichtige Felder:
- `strategy` (`manual|cost|quality|hybrid`)
- `primary_model`
- `rotation_enabled`
- `rotation_pool` (gewichteter Pool)
- `max_tokens`, `temperature`
- `updated_at`

## `prompts`

Versionierte Prompt-Dokumente pro Task-Type.

Wichtige Felder:
- `task_type`
- `version`, `version_number`
- `status` (`active|testing|retired|draft`)
- `system_prompt`, `template`, `variables`
- `performance` (Metriken)

Seed enthält initial mehrere Task-Prompts, u. a.:
- `extraction`
- `schema_discovery`
- `compression`
- `prompt_optimization`
- `relationship_detection`
- `summarization`

## `skills`

Metadaten zu verfügbaren Skills.

Wichtige Felder:
- `slug`
- `display_name`
- `is_enabled`
- `config_schema`
- `capabilities`
- `tuning`
- `performance`

Hinweis:
- Der Runtime-Dispatch läuft über `SkillRegistry` in Code. Diese Collection dient primär als konfiguratives/anzeigbares Metadatenmodell.

## `jobs`

Job-Lifecycle für Queue-Verarbeitung.

Wichtige Felder:
- `bull_job_id`
- `skill_slug`
- `entity_id`
- `status` (`queued|running|done|error|retrying`)
- `progress`
- `logs`
- `started_at`, `finished_at`

## `audit_log`

Zentrale Event- und Kosten-Transparenz.

Wichtige Felder:
- `ts`
- `category` (`crawl|learn|prompt|compress|error|export|config`)
- `level` (`info|warn|error|success`)
- `message`
- `details`
- optional: `tokens_used`, `cost_usd`

TTL:
- `ts` hat TTL-Index auf 90 Tage.

## Indexierung

Automatisch beim Start via `ensureIndexes()`.

Wichtige Indizes:
- `entities`: Textindex auf `name`, `keywords`, `knowledge_digest`
- `knowledge_chunks`: `content_hash` unique
- `jobs`: Status-/Entity-/Skill-Kombinationen
- `prompts`: `task_type + status + version_number`
- `providers`: `slug` unique
- `model_routing`: `task_type` unique
- `audit_log`: Zeit- und Kategorieindizes + TTL

## Integritätsregeln und aktuelle Grenzen

Aktuell werden viele Validierungen implizit durch TypeScript und API-Flow erreicht, aber:

- keine globale Schema-Validierung per Mongo JSON Schema
- keine Transaktionen über mehrere Collections
- keine hard-enforced Foreign Keys (Mongo-typisch)

Empfohlen für Produktion:
- Schema-Validierung pro Collection
- konsistente Domain-Validatoren in API-Layer
- optional Outbox/Inbox-Pattern für robuste Event-Kopplung
