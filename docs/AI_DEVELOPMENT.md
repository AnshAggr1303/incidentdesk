# AI-assisted development

## How this project was built

- **Planning (me, with Claude in chat):** I chose the problem (a small Shankh-style incident and on-call manager), the feature list, the data model (embedded timeline, referenced users, a partial unique index for grouping), the API shape and the folder structure. I wrote these rules into `CLAUDE.md`.
- **Implementation (Claude Code):** I split the plan into 14 GitHub issues with acceptance criteria. Claude Code then took one issue at a time: branch → code and tests → PR → GitHub Actions CI (lint, format, 80 server tests with Jest, Supertest and mongodb-memory-server, client build) → squash merge. `main` is protected, so nothing merges unless the `ci` check is green, admins included. Claude Code is credited as co-author on its commits.
- **My review and verification:** <!-- fill in only what you actually did -->
  - [ ] Ran the app locally (`docker compose up -d`, seed, `npm run dev`) and went through every flow: grouping, lifecycle, the 409 on an invalid transition, notes, rotation, dashboard
  - [ ] Read each PR's "How it works" and "Why this design" sections and checked them against the code
- **Issues found after the build:** reviewing the merged code with Claude in chat turned up two issues that CI didn't catch. `ESCALATION_MINUTES` was validated but never used (dead config), and the root `dev` script used a bare `&`, so Ctrl+C could leave the server running. Claude Code fixed both in this PR (`concurrently`, config removed).

## Code0 (CodeZero) activity log

I wasn't able to use Code0's agents (PR Reviewer, Bug Hunter, Test Writer, plan mode) on this codebase before the deadline, because sign-in didn't complete. Below is exactly what happened, so the problems can be reproduced.

### 1. Installing the extension

- **Used Code0 for:** installing CodeZero AI IDE (`frigga.code0`) from the VS Code Marketplace.
- **What happened:** the install failed with _"Error while installing 'CodeZero AI IDE' extension"_. I used **Try Downloading Manually**. macOS automatically unpacked the downloaded `.vsix` into a folder, so **Install from VSIX** had nothing to select.
- **What I verified myself:** I checked that the download was the genuine package by reading `extension.vsixmanifest` and `extension/package.json`: publisher `frigga`, id `code0`, version 2.3.4, requires VS Code `^1.90.0`. I then repackaged the unpacked files into a `.vsix` and confirmed it contained all 37 files, with `[Content_Types].xml` and `extension.vsixmanifest` at the root.
- **Outcome:** installed from the repackaged `.vsix`. The CodeZero panel appears in the activity bar.

### 2. Signing in to Frigga

- **Used Code0 for:** the **Sign in with Frigga** flow, which is needed before the team graph, chat and agents work.
- **What happened:** the browser opened and showed me signed in, but VS Code stayed on the sign-in screen. I tried <!-- N --> times.
- **What I verified myself:** I followed the troubleshooting steps in CodeZero's own README: retried from the panel, ran **CodeZero: Sign Out** then **Sign In**, fully quit and restarted VS Code, and checked for the browser's "Open Visual Studio Code?" prompt. <!-- add anything you saw in View → Output → CodeZero -->
- **Outcome:** still blocked at the deadline. I've reported it to Frigga with these steps.

### 3. <!-- Only if it really worked: e.g. "CodeZero: Open Repository Graph" / "Git Tree" / "Inline Blame" without sign-in. Otherwise delete this section. -->

### What I planned to use Code0 for (not done)

- **Code graph:** to check that every route goes routes → controllers → services → models, with no controller touching a model directly.
- **PR Reviewer / Bug Hunter:** on `alert.service.js` (the grouping race and the E11000 retry) and `lifecycle.service.js` (conditional updates).
- **Test Writer:** for gaps such as the dashboard window boundary and an `actorId` that doesn't exist on acknowledge.
- **Plan mode:** for the `dev` script and dead-config change, done with Claude Code instead.
