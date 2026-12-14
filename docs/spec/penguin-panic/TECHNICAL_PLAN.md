# Penguin Panic · Technical plan

[Package decisions and rules](PRODUCT.md) · [PixelLab assets and visual checks](DESIGN.md)

## Entry and seats

Use Team Arcade’s existing React/Vite client, TypeScript, Zod, Worker and SQLite-backed Room Durable Object. No new service, account system, asset store or player installation. The event uses the following separate entry and role rules.

1. Route **/holiday** to Host Penguin Panic or Join. **/holiday?room=CODE** opens the name form or resumes a saved seat. The invite contains only a room code. Serve the same SPA, including on direct refresh. The stage shows the code and Copy player link. Sharing the player link never grants controls.
2. Put the holiday mode and display identity in persisted room metadata on creation. Treat absent mode as ordinary Arcade. Authorize using the authenticated seat, never URL parameters. Only this mode allows Penguin Panic. Block other games, prepared imports, normal return-to-picker and ordinary-mode joins that bypass event rules.
3. Keep one host session as a nonplaying display. Omit it from rosters, picks, counts and every eligibility check. Count up to 100 participant seats in both admission checks, including the transaction. The organizer’s phone uses the same link as guests and occupies one of the 100. At capacity, a valid resume still works. In the lobby allow confirmed removal of disconnected, unclaimed seats to free space, invalidating those old sessions. Never reclaim live seats by name.
4. Save holiday sessions by room and role apart from ordinary resume pointers. Reuse token hashing, WebSocket hello, reconnect/backoff and server snapshots. Keep the same browser token through refresh. Only the stage may pause, end or restart. Disable ordinary automatic promotion for holiday rooms so a disconnected stage cannot grant host controls to a random phone. Preserve the display reservation until room expiry. If its saved token is lost, the practical fallback is a fresh room. Explain this to the host before play.

## Room and round behavior

| Source inspected in Team Arcade | Constraint and proposed change |
| --- | --- |
| `packages/shared/src/protocol.ts`, `apps/worker/src/room-do.ts` | The common limit is 12, enforced before and inside join. Keep it. Introduce a separate event admission path and validate mode, role, phase, names and available seats together. |
| `apps/web/src/App.tsx`, `apps/web/src/useRoomSocket.ts`, `wrangler.jsonc` | Existing invitations use /?room= and the existing SPA supports deep links. Keep ordinary routing and multiplayer pointers intact. Restore the correct holiday role and render stage or player controls. |
| `apps/worker/src/room-model.ts`, `apps/worker/src/room-do.ts` | Current host is a player, with transfer after 60 seconds offline. Scope reserved-stage behavior to this event including alarm scheduling. Keep connected event viewers hands-off by skipping the ordinary 15-minute disconnect. Use the actual 12-hour room inactivity expiry, and update it on admissions, authenticated connections and accepted commands. Automatic play and presence updates never extend room lifetime. |
| `packages/games/src`, `packages/game-core`, Worker game registry | Add a pure game module for legal islands, phase, choices, misses, draws, eliminations and projections. Inject server randomness and time. Test with deterministic fixtures. |

Persist version, instance, phase, round, active IDs, frozen island set, deadline, per-player accepted choices and miss streaks, pause flag, outcome and winner in the existing room state. Lock the live roster separately from the practice roster. A live game with two starters enters the duel. Practice always uses a vote, even with two players. Reopen admission on replay. Keep other game states and hibernating sessions compatible.

**Choice command.** Require an authenticated active seat, current instance and round, unique request ID and a legal island. Reject late, stale, malformed and spectator commands. Serialize replacements from each client. A retry must never overwrite a newer choice. Store before acknowledging. Acknowledge privately. Never include secret choices, interim totals, selection-dependent revisions or random seeds in public messages, reconnect projections or logs.

**Clock.** Send server time and deadline. Render the countdown locally. Use the existing alarm scheduler and check the deadline on incoming commands, including when an alarm is late. At or beyond zero, finish the old round once. Persist choices, random decisions and result transactionally before broadcasting. Give the next choice window a full 15 seconds even on delayed wake. A retry, duplicate alarm or reload cannot redraw a winner.

**Resolution order.** Follow [the game rules](PRODUCT.md). Practice skips all penalties. In live play first handle zero responses, then consecutive misses, then first-miss random assignments. If forfeits reduce the field to two or fewer, announce departures and go straight to the appropriate ending. Otherwise resolve the locked board. Commit the survivor set once. Distinguish pre-splash and post-splash counts. Pause only at safe transitions. Terminal outcomes take priority over pending pause. If the display is absent before a duel starts, hold until it resumes. Avoid alarm loops while held.

**Traffic.** A global per-pick broadcast would send roughly 10,000 messages for a single burst of 100 choices. Send individual receipts and phase snapshots, coalesce lobby presence, send stable roster data separately from small round deltas. Preserve the existing 4,096-byte inbound WebSocket guard. Measure actual outbound UTF-8 payloads with 100 long names, split roster batches if needed and verify complete reconstruction on resume. Do not load the normal game picker into an event room.

## Delivery and evidence

A three-hour target is tightest around admission, timer races and reconnects. Budget the first 45 minutes for an early capacity and playable-board proof, 60 minutes for the loop and recovery, 45 minutes for stress and device tests, and 30 minutes for corrections and review. These are estimates. Stop and report if capacity, session isolation or visual evidence fails. No delivery or deployment is implied by the estimate.

| Milestone | Checks before proceeding | Evidence to keep |
| --- | --- | --- |
| First proof · PP-01/02/04 | Start a local event without affecting an ordinary room. Render a secret pick and reveal on phone and stage with actual generated art. Exercise concurrent joins early. | First desktop and phone comparison beside the studies, connection counts and errors |
| Full game · PP-03/04/05/06 | Exercise practice then live play at 2, 3, 4, 8, 9 and 100. Check ties, unanimous picks, no early reveal, stale commands, direct wins, repeat duel reads, no duplicate winners, watch-only and rematch. | Rule fixtures and Worker tests including persisted results |
| Recovery · PP-02/07/08 | Test host phone as seat 100, concurrent requests for last slot, denied 101st player, reconnect at full capacity, disconnect before/after lock, inactivity, held rounds, zero responses, repeated misses, host token loss and hibernation. Verify ordinary transfer and 12-seat limits. | Worker results, browser journeys and redacted message inspection |
| Event rehearsal · all | Simulate 100 distinct players plus one stage. Burst all 100 picks in the final seconds, repeat with replacements and reconnects. Require 100 accounted seats, exact totals, no private leaks, duplicated transitions, missed accepted picks or unexplained disconnects. Compare real phone and desktop states and observe playback per DESIGN.md. | Timing, bytes, counts, failures, device captures, observed playback and independent review at the tested revision |

Verify a Zoom screen share from a second viewer while the host plays privately, including after the host phone is eliminated. A local socket simulation does not establish deployed capacity, Zoom readability or mobile network performance. See the local evidence below for exercised conditions and the limits of that rehearsal.

## Tool access and handoff

- Local Node 22.22.2 observed. Repo manifests specify React 19.2.8, Vite 8.2.2, Zod 4.4.3, Vitest 4.1.11, Playwright 1.62.1 and Wrangler 4.125.0. Local headless Chromium rendered the static layouts. No game was launched. PixelLab Pro Flash produced the three PNGs using existing subscription allowance. No additional purchases proposed. Sections 1.3 and 3.3 of the [PixelLab terms](https://www.pixellab.ai/termsofservice) permit commercial and noncommercial use of generated creations. Incremental hosting costs and available production capacity remain unknown.
- Existing scripts for later authorized work are `npm run dev` (local Worker), `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e`. Add a local multi-client rehearsal as part of implementation. No public endpoint or production testing assumed.
- The event uses the dedicated `/api/holiday/rooms` creation and joining routes, the existing hashed-token WebSocket, and its own game record in the existing SQLite state table. Stable roster batches carry at most 20 players. A pick writes its latest sequence and receipt in the same transaction, then replies only to the owner. Round transitions are alarm-driven and persisted before publishing.

## Local acceptance evidence

- PP-01, PP-03, PP-04 and PP-06 were rehearsed in Chromium against the approved stage and phone studies. At 1280×720 the stage showed the four fixed icebergs, exact counts and updated names after splash. At 390×844 and 320×568 the phone showed all four choices and its private confirmed #3. The 24-seat rehearsal covered 5/4/9/6 at reveal, a real network drop and recovery, elimination and a terminal winner. The two-player rehearsal covered the centered pair, The Last Fish and a stage reload after the winner. Observations were recorded through real 15-second picks, 3-second reveal, 3-second splash and the 5-second duel with audio off.
- PP-02, PP-04–08 have repeatable local Worker fixtures in `apps/worker/test/penguin-panic.integration.test.ts` and round fixtures in `packages/games/src/penguin-panic/index.test.ts`. The local external rehearsal used 99 simulated players, one 390×844 mobile player and one 1280×720 stage. It reached 100 seats, restored the phone at capacity, went from 100 to 8 to 4 to 2 through the duel, produced one winner and reopened on replay.
- Evidence is local. A Zoom share from a second viewer, a physical phone on a mobile network and deployed capacity require checks in those environments.
