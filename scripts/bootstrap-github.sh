#!/usr/bin/env bash
# One-time setup: creates the public GitHub repo under YOUR account, pushes the
# starter files, opens the issues in order and protects main.
# Run from the repo root:  bash scripts/bootstrap-github.sh [repo-name]
set -euo pipefail

REPO_NAME="${1:-incidentdesk}"

# --- preflight -------------------------------------------------------------
command -v gh >/dev/null || { echo "Install the GitHub CLI first: brew install gh"; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "Run: gh auth login"; exit 1; }
git config user.name  >/dev/null || { echo "Set git user.name first";  exit 1; }
git config user.email >/dev/null || { echo "Set git user.email first"; exit 1; }

OWNER="$(gh api user --jq .login)"
if gh repo view "$OWNER/$REPO_NAME" >/dev/null 2>&1; then
  echo "Repo $OWNER/$REPO_NAME already exists. Stopping so nothing is overwritten."
  exit 1
fi

echo "Commits will be authored as: $(git config user.name) <$(git config user.email)>"
echo "Creating public repo $OWNER/$REPO_NAME ..."

# --- repo + first commit ---------------------------------------------------
[ -d .git ] || git init -b main
git add -A
# [skip ci]: the scaffold (issue #1) doesn't exist yet, so CI has nothing to run
git commit -m "chore: bootstrap repo with CLAUDE.md, CI and issue specs [skip ci]"
gh repo create "$OWNER/$REPO_NAME" --public --source . --remote origin --push \
  --description "Lightweight incident & on-call manager (MERN)"

# squash merges only, auto-delete merged branches
gh repo edit "$OWNER/$REPO_NAME" --enable-squash-merge --enable-merge-commit=false \
  --enable-rebase-merge=false --delete-branch-on-merge

# --- issues, in order, so issue N matches docs/issues/NN-*.md ----------------
gh label create optional --repo "$OWNER/$REPO_NAME" --color cccccc \
  --description "Only if time allows; /ship-issue skips it" --force
for f in docs/issues/*.md; do
  title="$(head -n1 "$f" | sed 's/^# //')"
  body="$(tail -n +2 "$f")"
  if [[ "$f" == *optional* ]]; then
    gh issue create --repo "$OWNER/$REPO_NAME" --title "$title" --body "$body" --label optional
  else
    gh issue create --repo "$OWNER/$REPO_NAME" --title "$title" --body "$body"
  fi
done

# --- protect main: PR + green "ci" check required, admins included, no force-push
gh api -X PUT "repos/$OWNER/$REPO_NAME/branches/main/protection" --input - <<'JSON'
{
  "required_status_checks": { "strict": true, "contexts": ["ci"] },
  "enforce_admins": true,
  "required_pull_request_reviews": null,
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON

echo
echo "Done: https://github.com/$OWNER/$REPO_NAME"
echo "Next: claude --remote-control \"IncidentDesk\"   then type: /ship-issue"
