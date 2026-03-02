# GitHub Repository und Branch Protection (`main`)

## Ziel

Dieses Dokument beschreibt, wie das Projekt als **neues öffentliches GitHub-Repository** angelegt wird und wie `main` als geschützter Branch abgesichert wird.

## Voraussetzungen

- Git installiert
- GitHub CLI (`gh`) installiert
- `gh auth login` erfolgreich
- Admin-Rechte auf das Ziel-Repository

## 1. Lokales Repository initialisieren

Falls noch kein Git-Repo vorhanden:

```bash
git init -b main
git add .
git commit -m "docs: initial full documentation and project baseline"
```

## Schneller Weg per Skript

Im Repository liegt ein Automationsskript:

```bash
./scripts/create_public_repo_secure_main.sh <owner> <repo>
```

Das Skript:
- erstellt das Repo als `public` (falls noch nicht vorhanden),
- setzt `origin`,
- pusht `main`,
- aktiviert Branch Protection für `main`.

## 2. Öffentliches Repo anlegen und pushen

Beispiel:

```bash
gh repo create knowledgeOS --public --source=. --remote=origin --push
```

Wenn der Name bereits vergeben ist, alternativen Namen wählen (z. B. `knowledgeOS-core`).

## 3. Branch Protection für `main` setzen

### Option A: `gh api` (direkt)

Ersetze `<owner>` und `<repo>`:

```bash
gh api \
  -X PUT \
  -H "Accept: application/vnd.github+json" \
  /repos/<owner>/<repo>/branches/main/protection \
  -f required_status_checks.strict=true \
  -f required_status_checks.contexts[]="ci" \
  -f enforce_admins=true \
  -f required_pull_request_reviews.dismiss_stale_reviews=true \
  -f required_pull_request_reviews.require_code_owner_reviews=true \
  -f required_pull_request_reviews.required_approving_review_count=1 \
  -f restrictions=
```

### Option B: Rulesets (empfohlen für größere Teams)

Per GitHub UI:

1. `Settings`
2. `Rules` -> `Rulesets`
3. Neues Branch-Target `main`
4. Regeln aktivieren:
   - Pull Request vor Merge erforderlich
   - mindestens 1 Review
   - Status Checks erforderlich
   - Force Push verbieten
   - Branch Deletion verbieten
   - optional: linear history

## 4. Empfohlene Mindesthärtung

- `Require a pull request before merging`
- `Require approvals`: mindestens 1
- `Require status checks to pass`
- `Require branches to be up to date before merging`
- `Require conversation resolution before merging`
- `Include administrators`
- `Disallow force pushes`
- `Disallow deletions`

## 5. Zusätzliche Security-Maßnahmen

- **CODEOWNERS** pflegen (kritische Pfade absichern)
- Dependabot aktivieren
- Secret Scanning aktivieren
- Push Protection aktivieren
- Branch-Schutz auch für Release-Branches (`release/*`)

## 6. Verifikation

### Branch Protection prüfen

```bash
gh api /repos/<owner>/<repo>/branches/main/protection
```

### Repository-Sichtbarkeit prüfen

```bash
gh repo view <owner>/<repo> --json visibility,url
```

## 7. Typische Fehler

- `404` beim Protection-Endpoint:
  - falscher Owner/Repo
  - Branch `main` existiert noch nicht
- `403`:
  - fehlende Admin-Rechte
  - Token ohne benötigte Scopes

## 8. Scope-Hinweis für Token

Für Branch-Protection per API werden in der Regel Rechte auf Repository-Administration benötigt.

Empfehlung:
- fein-granularen Token mit minimal erforderlichen Rechten verwenden
- keine langfristigen, breit privilegierten Tokens in Klartext speichern
