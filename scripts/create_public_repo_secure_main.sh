#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Usage: $0 <owner> <repo>"
  echo "Example: $0 derdigitalaffine knowledgeOS"
  exit 1
fi

OWNER="$1"
REPO="$2"
FULL_REPO="${OWNER}/${REPO}"

if ! command -v gh >/dev/null 2>&1; then
  echo "Error: GitHub CLI (gh) is not installed."
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "Error: gh is not authenticated. Run: gh auth login -h github.com"
  exit 1
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Error: current directory is not a git repository."
  exit 1
fi

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [[ "${CURRENT_BRANCH}" != "main" ]]; then
  echo "Switching to main branch..."
  git checkout -B main
fi

if ! gh repo view "${FULL_REPO}" >/dev/null 2>&1; then
  echo "Creating public repository ${FULL_REPO}..."
  gh repo create "${FULL_REPO}" --public --source=. --remote=origin --push
else
  echo "Repository ${FULL_REPO} already exists."
  if ! git remote get-url origin >/dev/null 2>&1; then
    git remote add origin "https://github.com/${FULL_REPO}.git"
  fi
  git push -u origin main
fi

echo "Applying branch protection to main..."
gh api \
  -X PUT \
  -H "Accept: application/vnd.github+json" \
  "/repos/${FULL_REPO}/branches/main/protection" \
  --input - <<'JSON'
{
  "required_status_checks": null,
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": false,
    "required_approving_review_count": 1
  },
  "restrictions": null,
  "required_linear_history": true,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "block_creations": false,
  "required_conversation_resolution": true,
  "lock_branch": false,
  "allow_fork_syncing": true
}
JSON

echo "Done."
echo "Repository: https://github.com/${FULL_REPO}"
echo "Branch protection is active for main."
