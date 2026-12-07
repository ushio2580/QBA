# QBA — Development and verification log

Append concise entries chronologically. Link actual commits and sanitized evidence; distinguish observed facts from plans. This file is a development log, not live production telemetry. Keep raw logs out of Git unless sanitized and intentionally needed.

## 2026-11-24 — Bootstrap tracking kit
- Scope: documented proposed requirements, quality protocol, state and bug tracking templates.
- Application code: not inspected or modified by this kit author.
- Verification: no application tests run; no repository supplied.
- Next: run baseline audit with Codex in actual repository.

## Entry format
### YYYY-MM-DD — Task / requirement IDs
- Commit or working-tree reference:
- Goal and actual changes:
- Affected paths:
- Checks: `actual command` → PASS / FAIL / NOT RUN / BLOCKED (brief evidence).
- Bugs opened/fixed/reopened:
- Decisions/lessons:
- Remaining work / exact restart point:

## 2026-11-24 — Public repository baseline (static review)
- Source: https://github.com/ushio2580/QBA, main; four commits shown; exact SHA not captured.
- Observed root tree, README, manifest, Dockerfile and selected server/core/client source. No application files changed.
- Git remote clone unavailable in review environment; npm/build/tests not run on repository. No runtime or deployment evidence.
- Opened BUG-001/002/003 as source findings; documented existing architecture and missing expansion features.
- Next: Codex reads actual checkout and confirms findings, runs baseline checks, records SHA and fixes one verified bug at a time.

## 2026-11-24 — Initial local audit and agent workflow initialization
- Baseline: `main`, HEAD `d7b2339c84d47060b3f39ac6d03d3f254e4e4a64` (`Fix tournament bracket and mobile controls`). Read-only GitHub API confirmed remote `main` has the same SHA. GitHub connector is pull-only; the user handles pushes. No credentials were requested or inspected.
- Working tree at entry: no tracked modifications; pre-existing untracked `AGENTS.md`, `AGENTS.md:Zone.Identifier`, `START_HERE.md`, and `docs/`. Preserved all imports. Changes in this audit are documentation only; application files are unchanged.
- Scope: read current source, package/lock, migrations/seeds, tests, Docker/Render config, README and existing memory. Five independent read-only role reviews (gameplay, QA, security, frontend, DevOps) informed this summary; coordinator alone edited shared memory.
- Findings: BUG-001 reproduced as a production guard gap; BUG-002/003 remain source-confirmed. Added BUG-004 shared question-array mutation, BUG-005 repeated byes, BUG-006 player-to-spectator role detachment, and BUG-007 integration-test diagnostics. Runtime reproductions for BUG-002–007 remain NOT RUN. Prior bracket null-round fix has passing unit regression; socket path is not verified.
- Checks: `node test/core.test.js` → PASS (7/7); `npm run build` → PASS (40 modules; 1,929.93 kB JS / 486.24 kB gzip warning); `npm test` → BLOCKED (core file passes, integration child cannot bind local TCP; `/api/health` timeout); `node test/multiplayer.integration.test.js` → BLOCKED for same EPERM; `npm ls --depth=0` → PASS; `npm audit --json` → BLOCKED (`EAI_AGAIN`). A production-mode startup with `SESSION_SECRET` absent and temporary DB passed the secret check and reached listen, then failed only on sandbox `EPERM`.
- Deployment: `render.yaml` configures Docker, `/api/health`, `HOST=0.0.0.0`, `/var/data/qba.sqlite`, generated secret and a disk mount. The config is aligned on paper; actual Render disk/env/branch/auto-deploy/public URL and persistence were not inspected. No production smoke test or deployment occurred. Active matches are in memory and are interrupted by restart.
- Documentation updated: `AGENTS.md`, `README.md`, `docs/PROJECT_STATUS.md`, `docs/BUG_TRACKER.md`, `docs/DECISIONS.md`, `docs/PROJECT_SPEC.md`, `docs/QA_CHECKLIST.md`. No app code, CI, deployment settings, database, or source artifacts changed.
- Next step: fix BUG-001 in an authorized implementation task with missing/blank/default/short/valid-secret tests, then fix BUG-006; continue with tournament fairness/concurrency regressions. CI and physical-device/Render/load checks remain pending.

## 2026-11-24 — BUG-001 production secret validation
- Baseline: `main`, `b226721a7d1887c2bc0c96f91446d6fe4b84acf9`; working tree clean at task start; `origin/main` tracking ref matched. No remote API refresh, commit, push or deployment.
- Change: added `backend/config.js`, moved secret validation to the start of `backend/server.js` before SQLite is opened, and added `test/config.test.js`. Production rejects missing, blank, short and known placeholder secrets; development/test fallback is preserved. Updated README and project memory; Render's secret value was not accessed.
- Checks: `node test/config.test.js` → PASS (5/5); `node test/core.test.js` → PASS (7/7); `npm run build` → PASS_WITH_WARNING (existing 1.93 MB minified JS chunk); `npm test` → FAIL at multiplayer integration health wait; after extending the test, `node test/multiplayer.integration.test.js` → FAIL before its assertions (`QBA server did not become healthy`). The prior audit confirmed local bind denial (`EPERM`). Independent security review found no blocking issue.
- Bugs: BUG-001 locally verified as fixed. BUG-002–BUG-007 remain open; this task did not change those behaviors.
- Deployment: updated server now refuses production startup before opening SQLite if `SESSION_SECRET` is absent/invalid. Confirm a unique Render secret exists before deploying and keep it unchanged to preserve sessions. Live Render remains unverified.
- User then reported an intermittent freeze after a correct first answer and that Player 2 sometimes cannot move. Registered as BUG-008 without assigning a root cause. The previous integration test used one question and never resolved an answer; it is now extended to answer Q1 correctly from both sockets and verify both move in Q2. The user wants a complete local two-player check before any online test.
- Next: run `node test/multiplayer.integration.test.js` in WSL, then reproduce the full match on two local devices including touch controls. Collect phases/locks/socket status/position changes without tokens. Local TCP binding is blocked in this audit environment. Do not proceed online until local flow passes; afterward fix BUG-006 and cover tournament fairness/concurrency defects.

## 2026-11-24 — Display Settings save and Render startup configuration
- Baseline: `main`, commit `bf9775d4c336925ba6b533633dd33f8707800b97`; worktree clean at task start; local `origin/main` tracking ref matched. No remote refresh, commit, push, or deployment.
- Findings: `renderAccessibility()` passed a `<section>` into `new FormData`, causing the reported TypeError. Registered BUG-009. User-provided Render logs show the production server exits because `SESSION_SECRET` is absent or a known placeholder; the startup guard correctly stops before SQLite. `GET /api/me` 401 is expected without a host session; changing the session secret also invalidates prior sessions.
- Change: display settings dialog now uses an HTML form and submit event. Added `src/display-settings.js` to normalize the three checkbox values to booleans and `test/display-settings.test.js` to cover that mapping. README and memory now document Render environment setup and session behavior. No Render settings were accessed or changed.
- Checks: `node test/display-settings.test.js` → PASS (1/1); `node test/config.test.js` → PASS (5/5); `node test/core.test.js` → PASS (7/7); `npm run build` → PASS_WITH_WARNING (41 modules, existing large bundle warning); `npm test` → FAIL at multiplayer integration startup health wait (config/core/display suites pass; local TCP binding restriction remains). `node --check` for changed JS and `git diff --check` → PASS. Independent read-only review found no functional issue in the form fix.
- Limitation: no browser/device test confirmed saving/reloading display preferences; the networking test cannot reach its assertions in this sandbox. Render recovery requires the user to set a stable random `SESSION_SECRET` in the service Environment settings before deployment; do not share the value.
- Next: user sets Render's missing secret and redeploys to restore service. Commit/push the Display Settings fix manually, then verify save/reload in a browser. Keep multiplayer debugging local before further online gameplay tests.

## 2026-11-24 — Q2 movement report and test diagnostics
- Baseline: `main` at `bf9775d4c336925ba6b533633dd33f8707800b97`; prior Display Settings fix/docs were already uncommitted. Preserved them. No commit, push, deploy or production setting/database change.
- Report: user says Q2 appears too soon and both players cannot move; old FormData exception repeats. `HEAD` still contains the old `<section>`/`FormData` code; local working tree has the `<form>` correction. Render previously failed startup on missing/invalid `SESSION_SECRET`, so no successful deployment of that correction is evidenced. `/api/me` 401 remains expected without an authenticated host cookie.
- Review: independent read-only gameplay review traced the normal transition and found no proven server-side cause. `setQuestion` clears `lockedAnswer` and stored movement; ACTIVE input is sent and applied by server. BUG-008 remains open; do not speculate on the game-loop fix.
- Changes: integration test now has a 1-second reading phase, asserts both clients are unlocked in the same Q2 match, and continuously sends movement every 50 ms until server position changes. Test harness keeps the last 6 KB of child stdout/stderr, exits health polling as soon as the child fails, and waits for shutdown with a 1-second SIGKILL fallback; BUG-007 diagnostic behavior is verified.
- Checks: `npm test` → 3 test files passed (config/core/display), integration failed before assertions; direct integration run identified `listen EPERM` for `127.0.0.1` in 0.42s. `npm run build` PASS_WITH_WARNING (41 modules; existing large-chunk warning). `node --check` and `git diff --check` PASS.
- Limits/next: this tool environment blocks server binds, and no browser binary is installed, so no gameplay/browser test could run. User should run `node test/multiplayer.integration.test.js` in their own WSL shell, then two separate local browsers. Do not test online play until that local flow passes. Verify Display Settings locally and manually commit/push; set Render `SESSION_SECRET` before the next healthy deploy.

## 2026-11-25 — Q2 multiplayer reproduction / Render hosting review

- Baseline: `main` at `bf9775d4c336925ba6b533633dd33f8707800b97`; pre-existing uncommitted README, docs, frontend and integration-test edits plus untracked display-settings files were preserved. No app code was changed; no commit, push, deploy, or live match was created.
- Reproduction: user-run `node test/multiplayer.integration.test.js` in WSL failed after 10.38s at `test/multiplayer.integration.test.js:152`: Player 2's active Q2 state reported `self.locked === true`. Root cause remains unknown. Source review confirms `setQuestion()` resets answer locks and inputs before publishing the next question.
- Live check: public homepage GET returned HTTP 200; `/api/health` returned HTTP 200 with `ok: true`, service `qba`, and zero active tournaments. Deployed commit, WebSocket gameplay, persistent disk, and restart persistence were not verified. No secret was read.
- Hosting finding: repository config uses one Render Starter service, SQLite on a declared persistent disk, and in-memory active matches. A provider change or larger VM will not correct the reproduced Q2 state failure. Keep one instance until game state and storage are designed for multi-instance operation.
- Docs updated: `docs/PROJECT_STATUS.md`, `docs/BUG_TRACKER.md`, and `docs/QA_CHECKLIST.md`. No test was run by this reviewer; the WSL test output was supplied by the user. Current vendor pricing/docs were reviewed for Render and Railway; no hosting settings changed.
- Next: add sanitized identity/position/player-state diagnostics to QA30, rerun in WSL, and trace whether the Q2 payload belongs to Player 2 and whether its game state was cleared.

## 2026-11-30 — Arena bounds, Q2 movement and solo practice

- Baseline `main` at `bf9775d4c336925ba6b533633dd33f8707800b97`. Cached `origin/main` matched. Preserved pending README, docs, Display Settings, package script and test changes. No remote refresh.
- BUG-008/010. Baseline server functions reproduced a zone at X=-80 and an idle Q2 auto-lock after 750 ms. Fixed spawn and answer zone geometry in `backend/server.js`. QA30/32 drive two players to an outer and north zone, verify Q2 is still unlocked after 1.05 s and move both players.
- BUG-011. `src/main.js` updates answer markup on phase and question changes. `src/game.js` reuses the floor graphics. `src/style.css` puts controls below the canvas and preserves its aspect ratio.
- Private **Practice vs bot** at `/practice` shares the arena, server movement and feedback. It runs three seeded questions in memory. Updated `README.md` and `test/multiplayer.integration.test.js` with the entry point and regression coverage.
- Checks. `npm test` PASS 15/15 with authorized loopback access and temporary SQLite on Node 22. `npm run build` PASS with the existing chunk-size warning. Headless Chromium on Windows using the private WSL interface verified dashboard entry, emulated touch movement, retained answer nodes and canvas/control fit at 390×844 and 844×390. `git diff --check` PASS.
- Pending. No production deployment, cross-country latency, physical-device or load verification. Existing HTTP error logging remains available. A bounded gameplay diagnostic is a follow-up if the remote slowness persists.

## 2026-12-07 — Six-player tournament walkthrough

- Baseline `main` at `f0b1e0e046d76316daa13e4b7b691789553a02cf` with a clean worktree and a matching cached tracking ref. The remote was not refreshed.
- Added a Spanish host/player walkthrough to `README.md` and a six-player regression to `test/multiplayer.integration.test.js`. QA35 verified three simultaneous matches, one random bye in the second round, five completed duels and a single champion.
- The focused integration check passed. `npm test` passed 16/16 with authorized loopback access and temporary SQLite. `npm run build` passed with the existing chunk-size warning. A disposable Playwright run in headless Chromium opened seven independent sessions, verified QR rendering and join by link/code, answered via keyboard and confirmed the same champion on every page.
- Recorded BUG-012 after an isolated server reproduction. Response time was recorded for results but omitted from the duel's tie-break, causing an unnecessary extra question. The next gameplay check is to confirm BUG-012 over Socket.IO and verify the tie-break after correction.
- Physical QR scanning, device play, Render and concurrent load remain unverified. No deployment or application changes were required for the walkthrough.

## 2026-12-07 — English tournament guide and infographic prompt

- Baseline `main` at `f0b1e0e046d76316daa13e4b7b691789553a02cf`, with the earlier guide, QA notes and integration regression still in the working tree.
- Added English host/player instructions, six- and seven-player bracket examples, and an image-generation prompt to `README.md`. The seven-player example follows the local pairing check, which produced three duels plus a bye, two duels, and then the final.
- Checked the guide against the interface and recorded QA evidence. This documentation update does not change deployment or gameplay.
