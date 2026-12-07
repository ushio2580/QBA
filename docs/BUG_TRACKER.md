# QBA — Bug tracker

Initial audit baseline: `d7b2339c84d47060b3f39ac6d03d3f254e4e4a64`, 2026-11-24. BUG-001 was repaired in a follow-up starting at `b226721a7d1887c2bc0c96f91446d6fe4b84acf9`; other findings remain open unless noted. `OPEN` means work remains; `REPRODUCED` distinguishes an observed failure from static-only findings.

## Priority

P0: confirmed critical breach, data loss, tournament corruption or core outage. P1: core gameplay, unfair outcome, reconnection or significant security defect. P2: noncritical functional, QA or abuse concern. P3: cosmetic/minor issue.

## Index

| ID | Priority | Status | Summary | Evidence / requirement |
|---|---|---|---|---|
| BUG-001 | P1 | VERIFIED | Production rejects missing/default/short session secrets before SQLite initialization | `backend/config.js`, `backend/server.js`, `test/config.test.js`; P02/P20; live Render setting remains unknown |
| BUG-002 | P1 | OPEN | Simultaneous tied elimination favors slot B; exhausted tie uses nickname order | `continueAfterFeedback`; P12 |
| BUG-003 | P1 | OPEN | Round may start while tournament is paused during inter-round delay | `maybeAdvance`; P13/P14 |
| BUG-004 | P1 | OPEN | Sudden-death append can mutate the shared question array across simultaneous matches | `makeBracketRound` / `newGame`; P13 |
| BUG-005 | P2 | OPEN | Bye assignment does not avoid giving the same player consecutive byes | `pairPlayers` / `startRound`; P13 |
| BUG-006 | P1 | OPEN | Player-to-spectator socket role switch leaves player marked connected and bound to spectator socket | `spectator:attach`; P14/P15 |
| BUG-007 | P2 | VERIFIED | Integration harness now includes bounded child-server output on startup failure | `test/multiplayer.integration.test.js`; QA reliability |
| BUG-008 | P1 | VERIFIED | Prior answer position can cause an idle auto-lock in the next question | QA30 passes locally. The historical first snapshot failure remains unconfirmed. |
| BUG-009 | P2 | IMPLEMENTED_UNVERIFIED | Display Settings fix exists locally; live dialog behavior and deployed commit are unverified | `renderAccessibility`; P18; browser confirmation pending |
| BUG-010 | P1 | VERIFIED | Answer zones could spawn outside the arena after a player answered near the edge | QA32 and QA34 pass locally |
| BUG-011 | P2 | VERIFIED | Answer HUD was rebuilt on snapshots and draw updates, adding render work | QA34 confirms answer nodes persist during movement. Online latency remains unmeasured. |
| BUG-012 | P1 | OPEN / REPRODUCED | Correct-response time is omitted from duel scoring | `resolveQuestion`; P12, QA36 |
| BUG-013 | P2 | VERIFIED locally | Practice answer explanation was easy to miss | Shared question HUD and practice feedback timer; P09, QA37 |

## Entries

### BUG-001 — Production session secret fallback

- Status: VERIFIED locally; the Render environment variable remains unverified.
- Priority: P1. The initial audit lowered this from imported P0 because live exposure was unknown and session tokens are high-entropy random values; requiring a configured production key remains necessary.
- First observed: 2026-11-24; fixed in the working tree during follow-up from baseline `b226721a7d1887c2bc0c96f91446d6fe4b84acf9`.
- Root cause: missing `SESSION_SECRET` selected a fixed development key whose length passed the production guard. The guard ran after SQLite migrations and startup updates.
- Fix: `resolveSessionSecret` rejects absent, blank, under-32-character, development-default, and `.env.example` placeholder values in production. Server validation runs before SQLite opens. Development/test behavior retains the fallback; configured values are not rewritten.
- Evidence: `node test/config.test.js` PASS (5/5), including production rejection cases, valid configuration, local fallback, and a child-process startup check proving a missing secret does not create the SQLite file. Error messages do not include secret input.
- Regression: retain these tests and add a Render configuration check only when it can be performed without reading or sharing the value.
- Deployment implication: before deploying this fix, confirm a unique `SESSION_SECRET` is already configured in Render. If absent, the new server will fail early without touching SQLite. Keep an existing secret unchanged to preserve sessions.

### BUG-002 — Biased simultaneous-elimination and exhausted-tie rules

- Status: OPEN; current-source behavior confirmed, runtime scenario NOT RUN.
- Priority and requirement: P1, P12.
- Expected: survival, correct count, health, response time and sudden-death questions determine outcome without slot/name bias.
- Actual/source evidence: when both players die and `comparePlayers` returns zero, `continueAfterFeedback` sets the comparison to `-1`, awarding player B. After three sudden-death ties it picks by nickname order.
- Reproduction: equal stats, simultaneous elimination; repeat after swapping A/B slots. Separately force three exact sudden-death ties and swap nicknames.
- Root cause: fallback rules force a winner instead of providing an unbiased bounded resolution.
- Regression: winner invariant under slot/name swap; test simultaneous death and sudden-death exhaustion.
- Next: agree on a fair deterministic terminal policy if ties remain after the available question pool.

### BUG-003 — Inter-round timer advances while paused

- Status: OPEN; current-source behavior confirmed, runtime scenario NOT RUN.
- Priority and requirement: P1, P13/P14.
- Expected: pause freezes round transitions as well as active arena clocks.
- Actual/source evidence: `maybeAdvance` schedules a timeout whose callback allows both `active` and `paused` states, then calls `startRound` while paused.
- Reproduction: complete a round, pause during the rest delay, wait past the delay, inspect bracket; close during a separate delay.
- Root cause: the scheduled callback treats paused as an eligible state and is not canceled/rescheduled around pause.
- Regression: no new round until resume, exactly one transition afterward; close cancels progression.

### BUG-004 — Sudden death mutates question lists in other matches

- Status: OPEN; root cause confirmed by shared reference, runtime scenario NOT RUN.
- Priority and requirement: P1, P13.
- Expected: matches in the same round receive equivalent independent question sets; a match's sudden death cannot alter another match.
- Actual/source evidence: `makeBracketRound` creates one `questionSet` and passes the same array reference to each `newGame`; `continueAfterFeedback` appends sudden-death questions to `game.questions`.
- Reproduction: start two simultaneous matches, force one into sudden death while the other remains active, compare the other match's question count/order.
- Root cause: `newGame` retains the shared array instead of copying the list per arena.
- Regression: per-match list identity is independent; forcing sudden death in match A does not change match B.

### BUG-005 — Consecutive byes are not avoided

- Status: OPEN; source-level gap confirmed, multi-round runtime scenario NOT RUN.
- Priority and requirement: P2, P13.
- Expected: fair byes for odd rosters and avoid repeated byes whenever another eligible player can receive one.
- Actual/source evidence: `pairPlayers` shuffles every round without tracking previous bye recipients; `startRound` calls it with only current winners.
- Reproduction: deterministic five-player bracket where a first-round bye winner is drawn for the second-round bye while another player has played every round.
- Root cause: no bye history/weighting is passed into subsequent round pairing.
- Regression: no avoidable consecutive byes in 3/5/8-player brackets; no duplicate pairings.

### BUG-006 — Spectator attachment does not detach the player role

- Status: OPEN; current-source lifecycle defect confirmed, runtime scenario NOT RUN.
- Priority and requirement: P1, P14/P15.
- Expected: changing a player socket into spectator mode either retains a safe player session separately or detaches that player cleanly before the next round.
- Actual/source evidence: `spectator:attach` overwrites `socket.data.role` and joins the tournament room, but does not clear the player's `connected`/`socketId` association or leave prior rooms. Player input later requires `socket.data.role === 'player'`; state publishing still targets the stored socket ID.
- Reproduction: in a multi-round tournament, a player in the waiting area clicks “Watch another battle”; advance the bracket and try to control their next match. Also test reusing a socket to attach across rooms/roles.
- Root cause: role assignment and player membership lifecycle are updated independently.
- Regression: role change detaches or preserves player participation according to an explicit policy; no stale room subscriptions or uncontrollable “connected” participant.

### BUG-007 — Integration-test startup failures are difficult to diagnose

- Status: VERIFIED; the child server output is now included in a bounded startup-failure diagnostic.
- Priority: P2, QA reliability.
- Expected: startup failures show sanitized server diagnostics and cleanup waits for process exit.
- Actual/source evidence: the harness captures the most recent 6 KB from child stdout/stderr and includes it plus the exit code when health polling fails. A direct test run displayed `listen EPERM` and the child stack trace instead of only a generic timeout.
- Remaining limitation: the healthy multiplayer path still cannot be tested here because local TCP binds are denied. On shutdown, the harness now waits for process exit and sends SIGKILL after a 1-second fallback.
- Regression: induce or encounter a server startup failure and confirm the bounded child diagnostic identifies the cause without exposing secrets; run the healthy path in WSL.

### BUG-008 — Player 2 remains locked in question 2

- Status: VERIFIED for the idle auto-lock defect in the local two-client regression. The user's historical first active snapshot is separate evidence.
- Priority: provisional P1 because it can block the core multiplayer match.
- Report: Q1 can be answered correctly, but Q2 appears too quickly and Player 2 sometimes cannot move. Latest report says both players were unable to move in Q2. The same browser session also shows the old Display Settings FormData error.
- Reproduction: user ran `node test/multiplayer.integration.test.js` in WSL. It failed after 10.38 seconds at line 152: `stateB2.self.locked` was `true`, expected `false`, after both clients received active Q2 state in the same match.
- Reproduction in baseline server functions: an idle player at a north answer zone of Q1 could overlap a Q2 zone. A fixed random sequence yielded `lockedAnswer=null` at activation and a locked answer after 750 ms.
- Fix: reset both position and lock state before each question. Validate receiving identities in QA30. Accept a lock snapshot in `ANSWER_LOCK` if both players lock on the same tick.
- Regression: two independent sockets finish Q1 at an outer and north zone, start Q2 unlocked, wait past the hold timer, then both move authoritatively. PASS on local loopback. If the first-active-snapshot symptom recurs, capture player identity, phase, lock state, positions and connection state without tokens.
- Latest evidence: the user-provided WSL run reached the gameplay assertions and reproduced the Q2 lock failure. Render root and `/api/health` returned HTTP 200 on 2026-11-25; the health response reported zero active tournaments. No live match, socket handshake, deployed commit, disk mount, or persistence check was performed.

### BUG-009 — Display Settings FormData target is not a form

- Status: IMPLEMENTED_UNVERIFIED locally; live service responds, but the deployed commit and dialog behavior are unverified.
- Priority: P2, settings dialog save action throws and preferences are not applied.
- Reproduction: open Display Settings, change any checkbox, click Save preferences. The prior handler called `new FormData(modal.querySelector('section'))`, which throws because a `section` is not an `HTMLFormElement`.
- Root cause: the dialog used section markup while the submit handler assumed form semantics.
- Fix in working tree: dialog is now a `<form>`; save uses its submit event and `new FormData(form)`. `src/display-settings.js` normalizes the three checkbox values to booleans. This code is not in `HEAD` yet, so the currently served bundle can still throw the reported exception.
- Evidence: `node test/display-settings.test.js` PASS (1/1); Vite build PASS_WITH_WARNING. The error path is removed by source inspection; actual browser save/reload has not been tested.
- Regression: verify each preference applies its root CSS class and survives page reload in a desktop and mobile browser.

### BUG-010 — Answer zones outside the arena

- Reproduction: the baseline centers answer zones on the previous player X and offsets by up to 165 px. Finishing at X=85 generated a circle centered at X=-80 in a deterministic run of the baseline functions. Letter placement varied with the shuffle.
- Fix: build private, shuffled layouts from the fixed spawn coordinates. Move touch controls below the canvas and preserve the 16:9 canvas proportions in portrait and landscape.
- Evidence: QA32 verifies four complete circles in bounds for both players across Q1 and Q2. QA34 confirms Chromium fits the canvas and keeps the touch controls visible below it in portrait and landscape.

### BUG-011 — Repeated answer HUD rendering

- Source evidence: incoming state updated the HUD at around 20 Hz and Phaser updated it at approximately 10 Hz. Both paths recreated every answer node.
- Fix: use one HUD update loop and render the question and answer nodes on phase or question change. Cache the Phaser floor graphics and suppress movement/action sends while the transport is disconnected.
- Evidence: QA34 verifies the same answer nodes remain mounted during movement over Socket.IO.
- Remaining: measure frame timing and input latency on the physical devices and connections that reported slowness.

### BUG-012 — Correct-response time is omitted from duel scoring

- Reproduction on 2026-12-07. With equal HP and one correct answer each, simulated answer locks at 1,000 and 3,000 ms advanced to an extra question. The reproduction executed the real server scoring and transition functions with simulated I/O on Node 22.
- Root cause. `resolveQuestion` increments the participant's tournament-wide `responseTotal`. The match-local `responseTotal` read by `comparePlayers` stays zero for both players.
- Expected. When both players are alive and tied on correct answers and HP, the shorter total time for correct answers decides the duel before sudden death (P12).
- Regression. QA36 should check the full server path, including resetting the response total at each new duel. See BUG-002 for the separate outcome when a full tie survives sudden death.

### BUG-013 — Practice answer explanation was easy to miss

- Report on 2026-12-08. The host did not notice an explanation when playing **Practice vs bot**.
- Reproduced in a local Chromium run of the baseline. The explanation appeared in the instruction subtitle at 9 px on desktop during a three-second practice window. The tournament setup controls apply to tournament rooms.
- The shared HUD now shows the correct letter, answer text and any provided explanation in a dedicated panel. Practice uses the default five-second feedback window.
- QA37 verified the practice panel in Chromium on desktop and at two emulated phone sizes. QA38 verified that a regular tournament displays the panel to both players and honors the configured eight-second reveal. Production and physical devices remain unverified.

## Previously reported issue now addressed

The reported `Cannot read properties of null (reading 'map')` in tournament bracket rendering was addressed in commit `d7b2339` by building dense bracket-round arrays and normalizing null client input. `node test/core.test.js` passes the dense-array and null-normalization regression tests (7/7 total). End-to-end Socket.IO bracket serialization remains BLOCKED in this audit sandbox, so mark the runtime path implemented, not fully verified.

## Risks not promoted to bugs

- `GET /api/me` returning 401 without a host session is expected: the route handler returns the visitor to the public landing page. If it occurs after login, check the session cookie and whether `SESSION_SECRET` changed; changing it invalidates old host sessions.
- Six-digit room codes rely on the global `/api/join` IP rate limit; no per-room guessing lockout was found. Distributed guessing/fill risk is unquantified and was not reproduced.
- Render's generated secret and disk configuration are blueprint intent, not proof of live settings.
- No dependency advisory result is available because `npm audit` could not reach the registry.
