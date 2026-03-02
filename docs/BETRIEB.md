# Betrieb und Deployment

## Ziel

Dieses Dokument beschreibt den operativen Betrieb von KnowledgeOS in Entwicklung und in produktionsnahen Umgebungen.

## Services im Compose-Stack

Aus `docker-compose.yml`:

- `mongodb` (Port 27017)
- `redis` (Port 6379)
- `orchestrator` (Port 3001)
- `worker` (2 Replikate, Background-Jobs)
- `frontend` (Port 3000)
- `mongo-express` (Port 8081, Profil `dev`)

## Voraussetzungen

- Docker Compose oder Podman Compose
- `.env` mit gültigen Secrets
- Freie lokale Ports: `3000`, `3001`, `6379`, `27017`, optional `8081`

## Start und Stop

Start:

```bash
docker compose up -d
```

Stop:

```bash
docker compose down
```

Mit Volumes entfernen:

```bash
docker compose down -v
```

## Health und Basischecks

API:

```bash
curl -sS http://localhost:3001/health
```

Frontend:

```bash
curl -I http://localhost:3000
```

Mongo:

```bash
docker compose exec mongodb mongosh --eval "db.adminCommand('ping')"
```

Redis:

```bash
docker compose exec redis redis-cli ping
```

## Wichtige Umgebungsvariablen

Pflicht:
- `MONGO_PASSWORD`
- `ENCRYPTION_KEY`

Optional/ergänzend:
- `MONGO_EXPRESS_USER`
- `MONGO_EXPRESS_PASS`
- `MONGODB_URI`
- `REDIS_URL`
- `PORT`
- `UPLOAD_DIR`
- `PROVIDER_<SLUG>_API_KEY` (Fallback, falls nicht in DB gespeichert)

## Secrets und Schlüsselmanagement

### ENCRYPTION_KEY

Anforderung:
- exakt 32 Bytes (UTF-8) oder
- 64 Hex-Zeichen

Empfohlene Erzeugung:

```bash
openssl rand -hex 32
```

### API Keys

Provider Keys können:
- per API in verschlüsselter Form gespeichert werden oder
- als ENV zur Laufzeit injected werden.

Empfehlung Produktion:
- Nutzung eines Secret Managers (Vault, AWS Secrets Manager, GCP Secret Manager, etc.)

## Persistenz und Backups

Persistente Volumes:
- `mongo_data`
- `redis_data`
- `uploads`
- `playwright_data`

Empfehlung:
- regelmäßige MongoDB Dumps
- definierte Recovery-Prozedur mit RTO/RPO
- Versionierung wichtiger Konfigurationen (`providers`, `prompts`, `model_routing`)

## Logging und Monitoring

### Aktueller Stand

- Event-Logging in `audit_log` Collection
- SSE-Stream für UI-Monitor
- Kosten-/Token-Aggregation aus Audit-Daten

### Lücken

- kein zentrales Aggregat-Logging (ELK/OTel/Loki)
- keine Metrikpipeline (Prometheus/Grafana)
- keine Alerting-Regeln

Empfohlene Erweiterung:
- strukturierte Logs pro Service
- OpenTelemetry Instrumentierung
- Dashboards für Queue-Latenz, Error-Rate, Throughput

## Skalierung

### Worker-Skalierung

Worker sind asynchron und horizontal skalierbar. Mit Compose kann die Replikanzahl erhöht werden.

Beispiel:

```yaml
worker:
  deploy:
    replicas: 4
```

### API-Skalierung

Orchestrator ist weitgehend stateless. Bei horizontaler API-Skalierung:
- Load Balancer vorschalten
- konsistente Konfiguration/Secrets sicherstellen

## Sicherheit im Betrieb

Aktuell vorhanden:
- verschlüsselte Provider-Schlüssel
- TTL auf Audit-Logs

Für Produktion zusätzlich dringend empfohlen:
- API-Authentifizierung und Autorisierung
- CORS-Härtung (Whitelist)
- TLS-Termination
- Netzwerksegmentierung
- Image-Scanning und Dependency-Audits
- Branch Protection + geschützte Releases

## Troubleshooting

### Problem: `/health` liefert Fehler

Prüfen:
- Mongo erreichbar?
- `MONGODB_URI` korrekt?
- Credentials gültig?

### Problem: Jobs bleiben hängen

Prüfen:
- Redis-Verbindung (`REDIS_URL`)
- Worker läuft?
- Fehler in Worker-Logs

### Problem: Extraktion läuft nicht

Prüfen:
- Provider vorhanden und `is_active = true`
- Routing-Regel hat `primary_model` oder gültigen `rotation_pool`
- API-Key vorhanden (DB/ENV)
- Provider `base_url` erreichbar

### Problem: Upload schlägt fehl

Prüfen:
- Schreibrechte auf `UPLOAD_DIR`
- Multipart-Request enthält Feld `file`
- Ziel-Entity existiert (falls `entity_id` gesetzt)
