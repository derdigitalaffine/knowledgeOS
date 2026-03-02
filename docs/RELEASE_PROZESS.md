# Release Prozess

## Ziel

Standardisierter Ablauf für Releases von KnowledgeOS.

## Versionierung

Schema:

```text
vMAJOR.MINOR.PATCH
```

Beispiele:
- `v0.1.0` (erstes öffentliches Basisrelease)
- `v0.1.1` (Bugfix)
- `v0.2.0` (neue Features, rückwärtskompatibel)
- `v1.0.0` (stabile Major-Version)

## Vorbereitung

1. Arbeitsbaum sauber:

```bash
git status --short
```

2. Build/Checks lokal:

```bash
cd orchestrator && npm ci && npm run build
cd ../frontend && npm ci && npm run build
```

3. `CHANGELOG.md` aktualisieren
4. Doku für neue Features/Breaking Changes ergänzen

## Tag und Release

Beispiel für `v0.1.0`:

```bash
git checkout main
git pull --ff-only
git tag -a v0.1.0 -m "KnowledgeOS v0.1.0"
git push origin main --tags
```

GitHub Release erstellen:

```bash
gh release create v0.1.0 \
  --title "KnowledgeOS v0.1.0" \
  --notes-file CHANGELOG.md
```

## Qualität vor Veröffentlichung

- `main` Branch Protection aktiv
- CI grün
- keine offenen kritischen Security-Themen
- Changelog und Doku vollständig

## Nach dem Release

- Release Notes auf Konsistenz prüfen
- ggf. nächste Version im Changelog vorbereiten (`[Unreleased]`)
- offene Issues/Meilensteine updaten
