# Contributing to KnowledgeOS

Danke für deinen Beitrag zu KnowledgeOS.

## Entwicklungsprinzipien

- Kleine, überprüfbare Änderungen pro Pull Request
- Reproduzierbare Builds
- Dokumentation und Code gemeinsam ändern
- Keine Secrets im Repository

## Voraussetzungen

- Node.js 20+
- Docker oder Podman mit Compose
- GitHub CLI (`gh`) optional für Release/Repository-Operationen

## Lokaler Start

```bash
cp .env.example .env
docker compose up -d
```

Health prüfen:

```bash
curl -sS http://localhost:3001/health
```

## Branch-Strategie

- `main` ist geschützt
- Änderungen erfolgen über Feature-Branches
- Merge nur via Pull Request

Namenskonventionen:
- `feat/<kurze-beschreibung>`
- `fix/<kurze-beschreibung>`
- `docs/<kurze-beschreibung>`

## Commit-Konvention

Empfohlene Präfixe:
- `feat:`
- `fix:`
- `docs:`
- `chore:`
- `refactor:`
- `test:`

Beispiel:

```text
feat: add rss ingest retries for transient network errors
```

## Pull-Request-Checkliste

- [ ] Änderung ist auf einen klaren Scope begrenzt
- [ ] Dokumentation wurde angepasst
- [ ] Builds laufen lokal durch
- [ ] Keine Secrets/Keys im Diff
- [ ] Breaking Changes sind im PR klar beschrieben

## Code-Qualität

- TypeScript strict mode beibehalten
- Neue API-Endpunkte mit klaren Request/Response-Schemata dokumentieren
- Fehlerfälle explizit behandeln (keine stillen Failures ohne Audit/Log)

## Tests und Verifikation

Aktueller Stand:
- CI baut Frontend und Orchestrator

Erwartung bei neuen Features:
- mindestens ein reproduzierbarer Verifikationsschritt im PR-Text
- bei kritischen Pfaden zusätzlich automatisierte Tests

## Release-Grundsatz

- Releases werden getaggt (`vX.Y.Z`)
- Changelog wird vor Release aktualisiert
- Nur stabiler Stand aus `main` wird released

## Sicherheit

- Vulnerability-Funde nicht öffentlich als Issue posten
- Siehe `SECURITY.md` für den Meldeweg
