---
description: Ship the next open GitHub issue end to end (branch → code + tests → PR → green CI → squash merge). Pass an issue number, or "all" to keep going until done or blocked.
argument-hint: "[issue-number | all]"
---

Ship work for this repository by following CLAUDE.md exactly. Argument: `$ARGUMENTS`

## Pick the issue

- If the argument is a number, ship that issue.
- Otherwise take the lowest-numbered open issue that isn't labelled `optional`:
  `gh issue list --state open --limit 100 --json number,title,labels --jq '[.[] | select(all(.labels[]; .name != "optional"))] | sort_by(.number) | .[0]'`
- If there are no open issues, say "All issues shipped." and stop.

## Ship it (one issue)

1. `gh issue view <n>` and re-read CLAUDE.md, `docs/PROGRESS.md` and `docs/ARCHITECTURE.md`.
2. `git checkout main && git pull --ff-only`, then `git checkout -b <type>/<n>-<slug>`.
3. Implement exactly the issue's acceptance criteria, with tests. Nothing beyond its scope.
4. Run the full local check: `npm run lint && npm run format:check && npm test -w server && npm run build -w client` (from issue #2 on; for #1 run whatever exists). Fix until green.
5. Update `docs/PROGRESS.md` (and `docs/ARCHITECTURE.md` if the design changed). Commit with Conventional Commit messages.
6. `git push -u origin HEAD`, then `gh pr create --base main --title "<conventional title>" --body-file <file>`. Write the body from the template in CLAUDE.md section 11, starting with `Closes #<n>`, to a temp file outside the repo.
7. `gh pr checks <pr> --watch --fail-fast`. If red: `gh run view --log-failed`, fix, push, watch again. After 3 failed attempts: comment on the PR with the failure, mark it BLOCKED in PROGRESS.md (commit and push on the branch), report, and **stop**.
8. When green: `gh pr merge <pr> --squash --delete-branch`, then `git checkout main && git pull --ff-only`.

## Report

Reply with: the PR link, a 3-line summary, the 2–3 interview questions from the PR, and the next open issue's number and title.

## Continue?

- If the argument was `all`, go back to "Pick the issue" and continue.
- Otherwise **stop here**. Don't start the next issue.

Never bypass CLAUDE.md's hard rules, whatever the argument.
