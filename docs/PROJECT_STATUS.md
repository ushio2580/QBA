# QBA — Current project status

Last updated 2026-12-07. A six-player tournament reached one champion in both the Socket.IO regression and a local Chromium run. See `docs/DEVELOPMENT_LOG.md` for earlier audits and deployment evidence.

## Repository baseline

- Repository: `https://github.com/ushio2580/QBA`; branch: `main`.
- Initial local audit HEAD: `d7b2339c84d47060b3f39ac6d03d3f254e4e4a64` (`Fix tournament bracket and mobile controls`).
- Current review baseline is `f0b1e0e046d76316daa13e4b7b691789553a02cf` (`Fix arena answer zones and add bot practice`). The worktree started clean on `main`, matching the cached `origin/main`. A fresh remote comparison was not performed.
- At the 2026-11-30 task start the worktree contained uncommitted README, docs, package script, frontend and integration test changes plus untracked Display Settings files. Those changes were preserved. Local HEAD and the cached `origin/main` matched. The remote was not refreshed.
- Local HEAD and `origin/main` matched at audit start. A read-only GitHub API lookup confirmed the same commit SHA on remote `main`; the connected GitHub integration reports pull-only permission. The user owns pushes.
- No tracked changes existed at initial audit start. Pre-existing untracked imports were `AGENTS.md`, `AGENTS.md:Zone.Identifier`, `START_HERE.md`, and `docs/`; they were preserved. The initial audit changed documentation only. The later BUG-001 follow-up modifies the server/configuration code and tests as recorded below.
- Environment: Node `v22.22.1`, npm `9.2.0`; installed top-level packages match the manifest. `package-lock.json` is tracked.
- BUG-001 was included in commit `bf9775d`. A prior user log reported a Render startup failure; the current live `/api/health` GET returns HTTP 200. The deployed SHA, environment values, and disk attachment remain unverified; no secret was read.

## Architecture

- Frontend: Vite, vanilla JavaScript ES modules, Phaser 3 renderer, responsive CSS in `src/`.
- Backend: one Node/Express service with Socket.IO authoritative game state in `backend/server.js` and pure helpers in `backend/core.js`.
- Persistence: SQLite via `better-sqlite3`; numbered migrations and 30-question seed template in `db/`.
- Deployment: Docker on Render per `render.yaml`; Node 22; server binds configured `HOST` and `PORT`; health endpoint `/api/health`; same-origin Socket.IO; SQLite path `/var/data/qba.sqlite` matches the declared disk mount.
- Runtime model: completed records and quizzes persist in SQLite; active rooms/matches are held in process memory and are interrupted by restart. Do not scale to independent replicas.
- There is no `.github/workflows/` CI workflow. The existing two ZIP archives contain source/config files only according to their central-directory listings; no environment file or database was listed. `.dockerignore` excludes `.env`, `data/`, `node_modules/`, and build output.

## Feature inventory

`VERIFIED` applies only to the specific tested behavior in the evidence column, not to an entire requirement unless the acceptance case is covered.

| ID | Area | Status | Evidence and remaining work |
|---|---|---|---|
| P01 | Runnable platform | IMPLEMENTED_UNVERIFIED | Node/npm, installed dependencies, lockfile and production build verified. Clean `npm ci`, server health and production startup were not verified. |
| P02 | Host authentication/ownership | IMPLEMENTED_UNVERIFIED | Production secret validation and early startup rejection are verified by `node test/config.test.js`; broader auth/ownership integration cases are absent. |
| P03 | Quiz editor | IMPLEMENTED_UNVERIFIED | CRUD/editor code exists; no browser CRUD, Unicode or round-trip test. |
| P04 | Seed/import/export | IMPLEMENTED_UNVERIFIED | Unit test verifies at least 30 valid editable seed questions. CSV/XLSX/JSON import/export behavior is not tested. |
| P05 | Persistence/snapshots | IMPLEMENTED_UNVERIFIED | SQLite migrations and quiz snapshot code exist; no isolated restart-persistence or active-snapshot test. |
| P06 | Rooms/QR/lobby | IMPLEMENTED_UNVERIFIED | QA35 verifies the QR image, link, room code and six connected players locally. Physical QR scanning and public URL reachability remain unverified. |
| P07 | Real-time multiplayer | IMPLEMENTED_UNVERIFIED | QA29/30 cover two local clients. QA35 verified six player connections through tournament completion. Cross-country latency and load remain unmeasured. |
| P08 | Survival arena | IMPLEMENTED_UNVERIFIED | QA32 keeps all four answer zones within reach in both questions for both players. A three-question practice match runs against a bot. |
| P09 | Question flow | IMPLEMENTED_UNVERIFIED | Local tests cover locking, feedback, Q2 idle and movement, and three-question practice completion. Timeout boundaries remain unverified. |
| P10 | Health/rules | IMPLEMENTED_UNVERIFIED | Educational/arcade rule code exists; environmental HP floor and damage boundary tests are absent. |
| P11 | Responsive controls | IMPLEMENTED_UNVERIFIED | Chromium verifies the 16:9 canvas and unobstructed controls at 390×844 and 844×390. Emulated touch moves the player on the server. Physical device checks are pending. |
| P12 | Winner fairness | IMPLEMENTED_UNVERIFIED | QA35 verifies winners with different correct-answer counts. BUG-002 covers simultaneous elimination and exhausted sudden death. BUG-012 reproduces an extra question with equal correct-answer counts and HP despite different response times. |
| P13 | Tournament | IMPLEMENTED_UNVERIFIED | QA35 verifies three parallel duels, one bye in round 2 and one champion after five duels. Other roster sizes, repeated byes, sudden-death isolation and pause timing remain open. |
| P14 | Reconnection/host controls | IMPLEMENTED_UNVERIFIED | Reattach, 30-second grace and pause/resume code exists; not covered by executable integration tests. BUG-003 and BUG-006 remain. |
| P15 | Spectator/projector | IMPLEMENTED_UNVERIFIED | Multi-arena previews, bracket and selection code exist. Role switching has BUG-006; no spectator payload or browser test. Preview is a simplified DOM arena, not the Phaser renderer. |
| P16 | Enemies/hazards/power-ups | IN_PROGRESS | Current slice has a chaser, warning spike traps, dash and shield. Other enemy types, power-up drops and destructible props are absent. |
| P17 | Analytics/review | IN_PROGRESS | QA33 verifies private host practice, scoring and restart with no SQLite tournament records. Missed-question review and analytics/export verification are pending. |
| P18 | Accessibility/polish | IN_PROGRESS | Local working tree has the Display Settings form fix and boolean conversion test, but the fix is not in HEAD. Current deployed commit and browser save/reload behavior are unverified. Sound controls, explicit colorblind mode, and full focus/dialog handling remain missing. |
| P19 | Render deployment | IMPLEMENTED_UNVERIFIED | Live homepage and `/api/health` return HTTP 200; health reported 0 active tournaments. Deployed SHA, Render disk attachment/path, WebSocket gameplay, and restart persistence remain unknown. |
| P20 | Security/performance | IN_PROGRESS | BUG-001 is fixed and locally verified. BUG-011 reduces repeated HUD rendering, verified in Chromium. BUG-006 remains open. Advisory audit, cross-country latency and 30–50 client load remain unverified. |
| P21 | Robot Duel | TODO | Not implemented. |
| P22 | Quiz Royale | TODO | Not implemented. |
| P23 | Co-op Boss Battle | TODO | Not implemented. |

## Verified checkpoint improvements

The latest user checkpoint contains the earlier bracket/mobile fixes: the server creates dense bracket-round arrays, the frontend filters null/malformed rounds, dash and shield are separate server-validated actions with cooldown state, and mobile layout/control styles were expanded. Unit tests cover bracket serialization/normalization; an integration test now covers bracket state and dash/shield acknowledgements but could not run here.

## Audit checks and evidence

| Command/check | Result | Evidence / limitation |
|---|---|---|
| `git rev-parse HEAD`, `git status --short --branch`, recent log | PASS | SHA above; `main...origin/main`; no tracked modifications at entry, imported files untracked. |
| Read-only GitHub API lookup of `main` | PASS | Remote SHA equals local HEAD; no credentials requested or inspected. |
| `node -v && npm -v` | PASS | Node `v22.22.1`, npm `9.2.0`. |
| `npm ls --depth=0` | PASS | All top-level packages installed. `npm ci` was not run because dependencies were already present and it would remove/reinstall `node_modules`. |
| `node test/core.test.js` | PASS | 7/7 tests passed. |
| `npm run build` | PASS_WITH_WARNING | Vite transformed 40 modules and built successfully. JavaScript chunk is 1,929.93 kB minified / 486.24 kB gzip, above the 500 kB warning threshold. |
| `node test/multiplayer.integration.test.js` | BLOCKED | Waited for `/api/health`, then failed. A safe isolated server-start probe reached `listen` and received `EPERM`; this environment forbids local TCP binds. |
| `npm test` | BLOCKED | Core test file passed; integration test failed at startup for the same bind restriction. This is not evidence that Socket.IO acceptance passes or fails in WSL. |
| Production startup with `NODE_ENV=production`, no `SESSION_SECRET`, temporary DB | REPRODUCED | It passed the secret-length guard and reached `listen`, then failed only because bind is denied. BUG-001 reproduced without printing a secret. |
| `npm audit --json` | BLOCKED | npm registry lookup failed with `EAI_AGAIN`; dependency advisories remain unknown. |
| Browser/device/Render/restart/load checks | NOT RUN | No browser automation, physical-device run, Render dashboard, production test, or load test was performed. |

## Deployment and manual checks

`render.yaml` requests a 1 GB disk mounted at `/var/data`, sets `DATABASE_PATH=/var/data/qba.sqlite`, asks Render to generate `SESSION_SECRET`, and requires `PUBLIC_BASE_URL` to be supplied. The latest user-provided Render log confirms that the deployed service has no valid `SESSION_SECRET`, despite the Blueprint declaration. In the Render Dashboard, open the QBA service → Environment and add `SESSION_SECRET` as a secure, unique random value of at least 32 characters; save and deploy. Do not share its value. Keep it unchanged across future deployments; changing it invalidates existing host sessions (sign in again) but does not delete quizzes or results. No production settings were accessed by this audit. After the service starts, verify `/api/health`, then the deployed commit, disk attachment/path, public URL, WSS and persistence.

## Display Settings / Render follow-up — 2026-11-24

- Baseline commit: `bf9775d4c336925ba6b533633dd33f8707800b97`; branch `main`; worktree clean at task start.
- FormData root cause: `renderAccessibility()` passed a `<section>` to `new FormData`, which requires an `HTMLFormElement`. Replaced the section with a form and moved save handling to its submit event; checkbox values are normalized to booleans in `src/display-settings.js`.
- Render root cause: the new production guard is functioning as designed; Render's running environment does not provide a valid `SESSION_SECRET`. The server exits before opening SQLite. This is configuration, not a code failure. Add the secret in Render's Environment settings before a future deploy; current production settings were not changed.
- `GET /api/me` returns 401 without a valid host session; the router catches this and shows the public landing page. After setting a new session secret, sign in again because prior session hashes use the previous key.
- Checks: display settings unit test PASS (1/1), config tests PASS (5/5), core tests PASS (7/7), build PASS_WITH_WARNING (existing large bundle warning); `npm test` FAIL because the multiplayer integration test cannot bind/start its local test server in this environment. Browser interaction was not tested.
- Next: user adds a stable `SESSION_SECRET` in Render and redeploys to restore service. Then commit/push the local Display Settings fix manually and verify the dialog in a browser. Continue local two-player gameplay verification before further online testing.

## Q2 movement / repeated Display Settings report — 2026-11-24

- Baseline: local `main` HEAD remains `bf9775d4c336925ba6b533633dd33f8707800b97`. This worktree already contained uncommitted Display Settings and memory changes from the preceding task; those were preserved. No commit, push, remote setting change or deploy.
- New report: both players are said to be unable to move in Q2 and the transition appears too fast. The Display Settings `FormData` stack trace matches the committed old source: `git show HEAD:src/main.js` still passes a `<section>` to `FormData`. The corrected `<form>` exists only in the local worktree. Render's latest deploy failed before startup due to missing/invalid `SESSION_SECRET`, so production has not received a healthy build of this fix. A 401 from `/api/me` without a valid host cookie is expected; after secret rotation the host must sign in again.
- Review: an independent read-only review traced Q1→Q2 through FEEDBACK → 900 ms PREPARE → READING → ACTIVE. The server resets locked answer and input before ACTIVE and publishes state; no deterministic server defect was found in this normal path. Do not adjust timing or movement logic without reproduction.
- Change: expanded `test/multiplayer.integration.test.js` to use a 1-second reading phase, assert both players are unlocked in the same Q2 match, and send sustained 50 ms movement inputs. The harness captures the last 6 KB of child output, stops health polling when the child exits, and waits for shutdown with a 1-second SIGKILL fallback, resolving BUG-007's generic/slow startup diagnosis.
- Checks: `npm test` → FAIL / BLOCKED (config/core/display test files pass; integration child cannot bind); standalone `node test/multiplayer.integration.test.js` → BLOCKED before assertions with captured `listen EPERM` on `127.0.0.1` after 0.42s; `npm run build` → PASS_WITH_WARNING (41 modules, existing large bundle warning); `node --check` and `git diff --check` → PASS.
- Limits: no local multiplayer assertion, browser test or physical-device test could run. The tool environment blocks TCP listen even though the user has WSL Node installed. BUG-008 remains OPEN with no confirmed root cause; QA30 is stronger but unverified.
- Next: run the updated integration test from the user's own WSL shell. If it passes, reproduce Q1→Q2 in two separate local browsers and record phase, question number, `self.locked`, socket reconnect events and positions. Do not test online gameplay until those local checks pass. Verify Display Settings in a browser and commit/push the pending local fix manually; configure Render's secret before a healthy deployment.

## BUG-001 follow-up — 2026-11-24

- Starting commit: `b226721a7d1887c2bc0c96f91446d6fe4b84acf9`; branch `main`; working tree clean before implementation.
- Root cause: absent `SESSION_SECRET` selected a fixed development key, and its length passed the production-only guard. Validation also happened after SQLite migrations and startup updates.
- Fix: `backend/config.js` now rejects absent, blank, under-32-character, development-default, and `.env.example` placeholder secrets in production, while retaining the development/test fallback. `backend/server.js` validates before opening or mutating SQLite. Configured secrets are returned byte-for-byte to avoid invalidating sessions.
- Evidence: `node test/config.test.js` PASS (5/5); `node test/core.test.js` PASS (7/7); `npm run build` PASS_WITH_WARNING. The updated `node test/multiplayer.integration.test.js` fails before its assertions while waiting for `/api/health`; this environment's local bind restriction was confirmed during the initial audit. Render configuration and current production variable remain unverified.
- Next: run `node test/multiplayer.integration.test.js` in WSL, then reproduce BUG-008 on two local devices including touch controls. Collect phases/locks/socket status/position changes without tokens. Do not proceed online until the local flow passes. Then fix BUG-006 and cover tournament fairness/concurrency regressions.

## Q2 integration reproduction / Render check — 2026-11-25

- User's WSL run of `node test/multiplayer.integration.test.js` failed at Q2: Player 2's active state reported `self.locked: true` (expected false). This is the first multiplayer run to reach gameplay assertions; QA30 movement checks did not run.
- Source inspection shows `setQuestion()` resets both players' lock and input state before Q2. Root cause is still unknown; the failing test omits identity/position details. One hypothesis is a missing player-state entry: `gamePublicState()` can serialize `locked: true` when `self` is absent because `self?.lockedAnswer !== null` evaluates true. Check `self.id` and coordinates before changing game logic.
- Read-only live checks: homepage returned HTTP 200; `/api/health` returned HTTP 200 with `ok: true` and `activeTournaments: 0`. This confirms the service responds now, but not a specific deployed commit, persistent disk, Socket.IO gameplay, or SQLite persistence. No live match was created.
- Hosting configuration remains one Render Starter service with a 1 GB disk in `render.yaml`. Active tournament state is in memory; restarting or deploying interrupts matches, and the SQLite disk setup cannot be horizontally replicated as-is.

## Prioritized next work

1. Recheck Q1→Q2 on two physical devices. If slowness persists, capture round-trip latency, frame timing and connection state with a bounded diagnostic that excludes tokens and answers.
2. Verify the same two-device path on Render after an authorized deployment. Compare loopback and remote results before attributing latency to location.
3. Verify Display Settings save/reload locally, then commit/push the pending local fix manually. In Render, verify the deployed commit and persistent disk/path without sharing environment values.
4. Fix BUG-006 role/socket detachment before relying on player-to-spectator transitions.
5. Add regressions for BUG-002/003/004/005 and exercise brackets; then configure CI and continue device, persistence, WSS and load checks.
