# QBA — Quality gates and test matrix

The gate matrix records the latest known result; checks without evidence remain NOT RUN. Use actual commands discovered in the repo and do not infer a pass from static inspection. Suggested tools if missing: Node test runner/Vitest, Socket.IO client integration tests, Playwright for browser E2E; adopt incrementally if compatible.

## Gate matrix
| Test ID | Requirement | Acceptance case | Latest result |
|---|---|---|---|
| QA01 | P01 | Fresh setup/build/start; health endpoint works. | NOT RUN |
| QA02 | P02/P20 | Unauthorized host API/socket operations and cross-owner quiz access rejected. | NOT RUN |
| QA03 | P03/P04 | CRUD, 2–4 answers, true/false, Unicode, invalid imports, round-trip export. | NOT RUN |
| QA04 | P05 | Restart retains quizzes/results; edits do not change active quiz snapshot. | NOT RUN |
| QA05 | P06 | Separate clients join same QR room; invalid code/locked room rejected; lobby updates. | NOT RUN |
| QA06 | P07 | Separate rooms isolated, authoritative state, invalid input/score rejected. | NOT RUN |
| QA07 | P07/P09/P15 | Inspect network payloads before reveal: no correct answer or confidential choice leakage. | NOT RUN |
| QA08 | P08/P11 | Keyboard/touch movement, diagonal speed, collisions, orientation and resizing. | NOT RUN |
| QA09 | P09 | 0.75s lock, one answer only, timeout, correct reveal, transition and protection. | NOT RUN |
| QA10 | P10 | HP clamps, damage cooldown, correct/wrong/timeout effects, educational HP floor. | NOT RUN |
| QA11 | P12 | Ties, simultaneous elimination, sudden-death exhaustion and deterministic results. | NOT RUN |
| QA12 | P12/P16 | Safe spawn, reachable answers, bounded enemies, mirrored/equivalent difficulty, anti-copy behavior. | NOT RUN |
| QA13 | P13 | 2, 3, 5, 8, 32 participants; no duplicate pairing, valid byes and one champion. | NOT RUN |
| QA14 | P13/P14 | Concurrent/repeated events cannot advance a match twice. | NOT RUN |
| QA15 | P14 | Reconnect within grace, expired grace forfeit, pause/resume timers, no duplicate player. | NOT RUN |
| QA16 | P15 | Host watches active matches, eliminated players spectate without answer leakage. | NOT RUN |
| QA17 | P17 | Analytics match server attempts; exports correct; review cannot expose upcoming questions. | NOT RUN |
| QA18 | P18 | Keyboard access, non-color labels, reduced motion, mute and readable UI. | NOT RUN |
| QA19 | P11/P19 | Physical Android/iOS/iPad/PC on reachable public URL; QR and multitouch. | NOT RUN |
| QA20 | P19 | Production build, PORT, HTTPS/WSS, persistent volume and restart test. | NOT RUN |
| QA21 | P20 | 30–50 concurrent simulated clients; report duration, workload, p95 latency/tick timing, disconnects, CPU/memory where measurable. | NOT RUN |
| QA22 | P21–P23 | Mode-specific gameplay and end conditions if implemented; otherwise explicitly deferred. | NOT RUN |

## Execution policy
- On each change: targeted tests plus applicable regression suite, lint/typecheck/build if defined. Run integration checks for changes to server or protocol. Run E2E for gameplay/host flow changes when environment permits.
- Before release: all core cases, security, restart persistence, real-device checks and representative load test; record blockers instead of inventing passes.
- Add new cases with stable IDs and references to BUG IDs. Keep latest result plus commit/date/command or evidence link; retain history in DEVELOPMENT_LOG.
- Use deterministic seeds/fake clocks in tests where feasible. Isolate test database/rooms. Do not test destructive paths in production.
- For ongoing verification: configure CI on push/PR once real scripts exist. Optional scheduled audit and external uptime/error monitoring require separate setup. Markdown alone does not execute tests or collect production logs.

## Regression cases added after public source review
| ID | Related | Case | Result |
|---|---|---|---|
| QA23 | BUG-001 | Production missing/blank/default/short secret fails before SQLite opens; valid 32+ character secret passes without rewriting; development fallback remains available. | PASS (`node test/config.test.js`, 5/5) |
| QA24 | BUG-002 | Equal simultaneous deaths and exhausted sudden death: fair rule, invariant under slot/name swap. | NOT RUN |
| QA25 | BUG-003 | Pause during inter-round rest freezes advancement; resume advances once; close cancels progression. | NOT RUN |
| QA26 | P15/P20 | Audit spectator role switching, room membership, answer-related data leakage. | NOT RUN |
| QA27 | P19/P20 | Inspect committed ZIP contents safely for secrets, DBs and unnecessary binaries; no extraction into working tree. | PARTIAL (file list only; no `.env` or database paths listed) |
| QA28 | P13 | Bracket rounds are dense and client ignores sparse null rounds/malformed player arrays. | PASS (`node test/core.test.js`) |
| QA29 | P07/P11/P13 | Two real sockets verify bracket state, rival sync, server movement, dash and shield acknowledgements. | PASS (local Socket.IO integration) |
| QA30 | P07/P09/P11 | Lock Q1 at the outer and north zones. Verify two distinct players stay unlocked in Q2 after the hold timer and both then move. | PASS (local Socket.IO integration) |
| QA31 | P18 | Save each Display Settings checkbox; verify booleans persist in localStorage, classes apply, and choices reload correctly. | PARTIAL (`node test/display-settings.test.js` PASS 1/1; browser save/reload not run) |
| QA32 | BUG-010/P08/P11 | Verify all four answer circles are visible within world bounds and spawn is outside them for both players across Q1 and Q2. | PASS (local Socket.IO world geometry) |
| QA33 | P07/P08/P17 | A host can play three questions against a bot and restart. Guests, foreign origins and duplicate sessions are denied. Verify no saved tournament, match or attempts. | PASS (local Socket.IO and temporary SQLite) |
| QA34 | BUG-010/BUG-011/P11 | Open practice from the dashboard in Chromium. Check 16:9 canvas fit and unobstructed controls at 390×844 and 844×390. Move with emulated touch and verify the answer nodes are retained across server snapshots. | PASS (local production build, headless Chromium, temporary SQLite) |
| QA35 | P06/P07/P13 | Start with six connected players. Verify three active pairs, redrawing the three winners into one pair plus one bye, five completed duels and one champion. | PASS (2026-12-07, Socket.IO regression and headless Chromium). Browser verified QR rendering and invitation link/code entry. Camera scanning was not run. |
| QA36 | BUG-012/P12 | With two living players at equal HP and equal correct counts, confirm faster correct responses decide the duel and totals reset for the next duel. | FAIL for tie-breaking in isolated server scoring and transition reproduction (2026-12-07). Socket.IO path and reset check pending. |
| QA37 | BUG-013/P09 | In **Practice vs bot**, verify the correct letter, answer text and explanation appear after the reveal, with about five seconds to read, and clear for the next question. | PASS in local Chromium at 1280×800, 390×844 and 844×390 (2026-12-08). |
| QA38 | BUG-013/P09 | In a regular two-player room with **Feedback time** set to 8, verify both the correct and incorrect player see the correct answer and the custom explanation only after reveal, and the panel remains past five seconds. | PASS in local Chromium at 1280×800 and 390×844 (2026-12-08). |

## Audit execution evidence — 2026-11-24

Baseline: `d7b2339c84d47060b3f39ac6d03d3f254e4e4a64`; Node `v22.22.1`; npm `9.2.0`.

| Command/check | Result | Evidence |
|---|---|---|
| `node test/core.test.js` | PASS | 7/7 tests passed, including the bracket dense-round and null-round regressions. |
| `npm run build` | PASS_WITH_WARNING | Vite transformed 40 modules and built `dist/`; JS bundle 1,929.93 kB minified / 486.24 kB gzip exceeds the 500 kB warning threshold. |
| `node test/multiplayer.integration.test.js` | BLOCKED | Fails waiting for `/api/health`; safe server-start probe reaches `listen` then gets `EPERM` on local TCP bind. |
| `npm test` | BLOCKED | Core test file passes; Socket.IO integration cannot start under this sandbox restriction. Rerun in WSL where local binds are allowed. |
| `NODE_ENV=production` startup with `SESSION_SECRET` omitted and a temporary SQLite DB | FAIL / BUG-001 reproduced | Server passed the secret guard and reached `listen`; only the environment's `EPERM` prevented binding. No secret was printed. |
| `npm audit --json` | BLOCKED | Registry request failed with `EAI_AGAIN`; dependency advisories unknown. |
| `npm ls --depth=0` | PASS | All manifest top-level dependencies are installed. `npm ci` was not run because it would remove/reinstall the existing `node_modules`. |
| GitHub `main` SHA lookup | PASS | Read-only API returned the same SHA as local HEAD. |
| Browser/physical devices/Render/load | NOT RUN | No browser framework or device run; no Render dashboard or production settings were accessed; no load run. |

At the initial audit, the integration test suppressed child stdout/stderr. The Q2 follow-up below updates it to retain the last 6 KB for startup diagnostics, fail fast when the child exits, and wait for shutdown (with a 1-second SIGKILL fallback); the random test port, isolated temporary SQLite DB and synthetic credentials remain. See BUG-007. No production DB, secrets, deployment, or user data were accessed.

## BUG-001 follow-up — 2026-11-24

Baseline: `b226721a7d1887c2bc0c96f91446d6fe4b84acf9`.

| Command/check | Result | Evidence |
|---|---|---|
| `node test/config.test.js` | PASS | 5/5; rejects absent/blank/short/placeholders, accepts a 32-character value and preserves configured bytes, keeps the development fallback, and verifies production exits before creating SQLite. |
| `node test/core.test.js` | PASS | 7/7 existing regressions. |
| `npm run build` | PASS_WITH_WARNING | Production build succeeds; existing large JavaScript chunk warning remains. |
| `node test/multiplayer.integration.test.js` | FAIL / BLOCKED | Updated two-question case does not reach its assertions; startup health wait fails with `QBA server did not become healthy.` Prior isolated audit confirmed local bind denial (`EPERM`). Rerun in WSL. |

Render's live `SESSION_SECRET` was not inspected. Verify that it exists without exposing its value before deploying; live-host configuration remains unverified.

## Q2 movement / Display Settings follow-up — 2026-11-24

Baseline HEAD: `bf9775d4c336925ba6b533633dd33f8707800b97`; branch `main`. Existing uncommitted Display Settings changes were preserved.

| Command/check | Result | Evidence |
|---|---|---|
| `npm test` | FAIL / BLOCKED | Config, core and display unit files pass; integration child cannot bind the server socket. |
| `node test/multiplayer.integration.test.js` | BLOCKED | In 0.42s the improved harness captured `listen EPERM: operation not permitted 127.0.0.1:<port>` and exited before multiplayer assertions. |
| `npm run build` | PASS_WITH_WARNING | 41 modules; existing >500 kB JS chunk warning. |
| `node --check test/multiplayer.integration.test.js` | PASS | Updated two-socket test syntax is valid. |
| Browser / physical devices | NOT RUN | No browser binary is installed in this environment; network restriction also prevents a local server. |
| Render gameplay | NOT RUN | User workflow requires completing local gameplay first; current deployment log shows startup failure due to missing/invalid `SESSION_SECRET`. |

QA30 was strengthened to model a 1-second reading phase, assert both players are unlocked in the same Q2 match, and send movement inputs every 50 ms. This improves the regression check but does not verify a gameplay fix; BUG-008 remains open pending a real local run.

## Display Settings / Render follow-up — 2026-11-24

Baseline: `bf9775d4c336925ba6b533633dd33f8707800b97`.

| Command/check | Result | Evidence |
|---|---|---|
| `node test/display-settings.test.js` | PASS | 1/1; converts checked values to booleans and defaults unchecked values to false. |
| `node test/config.test.js` | PASS | 5/5 production-secret configuration regressions. |
| `node test/core.test.js` | PASS | 7/7 existing regressions. |
| `npm run build` | PASS_WITH_WARNING | 41 modules; existing large JavaScript chunk warning remains. |
| `npm test` | FAIL / BLOCKED | Display, config and core test files pass. Socket.IO test server fails before assertions while waiting for `/api/health`; local bind restriction was confirmed in earlier audit. |
| Browser settings interaction | NOT RUN | No browser automation or physical-device test in this environment. |
| Render deployment | BLOCKED | User's log shows the production guard exits because `SESSION_SECRET` is absent or a known placeholder. No dashboard setting was changed. |

## Q2 integration reproduction / live health — 2026-11-25

| Check | Result | Evidence / limitation |
|---|---|---|
| User-run `node test/multiplayer.integration.test.js` in WSL | FAIL / REPRODUCED | After 10.38s, Player 2 was still reported locked in active Q2 at line 152. The test stopped before checking Q2 movement. |
| Render homepage GET | PASS | Returned HTTP 200 and the QBA HTML shell. This does not verify browser rendering or gameplay. |
| Render `GET /api/health` | PASS | Returned HTTP 200 with `ok: true`, service `qba`, and 0 active tournaments at the time checked. Socket.IO gameplay, deployed SHA, disk mount, and restart persistence were not checked. |
