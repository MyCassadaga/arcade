# Protocol and State Contract

## Design rule

Use one typed protocol shared by frontend and worker. Do not duplicate string message names or schemas in multiple packages.

## Suggested client messages

```ts
type ClientMessage =
  | { type: "room.reconnect"; requestId: string; payload: { sessionToken: string } }
  | { type: "host.selectGame"; requestId: string; payload: { gameId: string } }
  | { type: "host.startGame"; requestId: string; payload: Record<string, never> }
  | { type: "host.advance"; requestId: string; payload: Record<string, never> }
  | { type: "host.backToArcade"; requestId: string; payload: Record<string, never> }
  | { type: "game.command"; requestId: string; payload: { command: unknown } };
```

Room creation/join may use HTTP first and upgrade to WebSocket afterward, or use a WebSocket handshake. Prefer whichever results in cleaner authentication and testing. Do not create two unrelated state models.

## Suggested server messages

```ts
type ServerMessage =
  | { type: "room.snapshot"; payload: RoomView }
  | { type: "room.presence"; payload: PresenceView }
  | { type: "game.state"; payload: GameViewerState }
  | { type: "command.ack"; requestId: string; payload: { accepted: true } }
  | { type: "error"; requestId?: string; payload: { code: string; message: string } };
```

The application does not send periodic ping, heartbeat, or state-refresh messages. An authenticated socket remains silent until an intentional player command or a server-pushed state change occurs.

## Room public view

```ts
interface RoomView {
  roomCode: string;
  players: Array<{
    id: string;
    displayName: string;
    connected: boolean;
    isHost: boolean;
    score: number;
  }>;
  selectedGameId: string | null;
  roomPhase: "lobby" | "playing" | "results";
}
```

## Viewer game state

Avoid one universal object with every secret and a client-side `hidden` boolean.

Build projections by viewer:

```ts
interface GameViewerState {
  gameId: string;
  phase: string;
  public: unknown;
  private?: unknown;
}
```

Examples:

Impostor non-impostor private state:
```json
{ "role": "player", "secretWord": "microwave" }
```

Impostor private state:
```json
{ "role": "impostor" }
```

No other client receives the other variant.

## Idempotency

Every mutating client command should have a `requestId`.

The server should guard against accidental duplicate processing caused by reconnect/retry, at least for commands where duplication changes score or phase.

A small bounded set of recently processed request IDs per player is sufficient for MVP.

## Stale commands

Commands invalid for current phase are rejected rather than coerced.

Example: a delayed `submit clue` arriving after the room entered voting returns `STALE_PHASE` and does not mutate state.

## Server error codes

Recommended stable codes:

- ROOM_NOT_FOUND
- ROOM_EXPIRED
- ROOM_FULL
- NAME_TAKEN
- INVALID_NAME
- INVALID_SESSION
- NOT_HOST
- INVALID_PHASE
- INVALID_COMMAND
- ALREADY_SUBMITTED
- PLAYER_NOT_ACTIVE
- GAME_NOT_AVAILABLE
- TOO_FEW_PLAYERS
- SERVER_ERROR

UI text may be friendlier than codes.

## Categories commands and projections

`categories.submitAnswer` is strict: `{ type, gameInstanceId, roundNumber, answer }`, with a UUID game instance, integer round 1–5, and 1–40 trimmed UTF-16 code units (the same bound used by the browser textarea). Unexpected fields are rejected. The pure engine verifies the instance, round, submission phase and frozen active roster. Replay creates a fresh instance; existing game command shapes are unchanged.

During submission, Categories public state contains the current category, submission/roster counts, game/round metadata and scores; it excludes answers, author mappings, normalized values, and future categories. Private state contains only the viewer's own answer/status. Once all active players submit, public `groups` contain `unique` or `cancelled` results with answer/author pairs. Normalized matching keys remain server-owned. Reveal applies each unique author's +1 delta atomically with game state and the request ledger. Host advance changes phases without scoring again.

The five selected categories are frozen in the stored JSON at creation so editing the built-in deck cannot change an active game after eviction. No table or storage migration is needed. See [Categories rules](GAME_SPEC_CATEGORIES.md).

## AFTERPRINT commands and projections

`afterprint.submitOrder` is strict: `{ type, gameInstanceId, puzzleNumber, eventIds }`. The instance is a UUID, the puzzle number is a positive integer, and `eventIds` is an exact five-value permutation of `A` through `E`. The pure engine verifies the frozen active player, current instance/date puzzle, playing phase, and four-attempt limit. Existing persisted request IDs prevent an accepted submission from consuming a second attempt on retry.

The public view contains the UTC puzzle number, bank version, explicit 25-cell target, five bounded diagram events, immutable initial order, compact attempt history, active player ID, and solved flag. Roll/Wipe paths contain two to five 0–24 cell indices; attempts contain only five event IDs, mismatch count, and solved state. The authored validation order is never stored in active game state or projected. The private view only says whether this viewer may submit.

The Worker persists a correct attempt or fourth miss together with the room transition to results before broadcasting. Reviewing an attempt runs the same simulator in the browser without sending a command. See [AFTERPRINT rules](GAME_SPEC_AFTERPRINT.md).

## Shirt Fight commands, assets, and projections

Shirt Fight WebSocket commands are strict `shirtFight.submitSlogan`, `shirtFight.finishSlogans`, `shirtFight.submitShirt`, and `shirtFight.submitVote` variants. Every command carries the UUID game instance and integer phase nonce. Slogans are trimmed and limited to 80 UTF-16 code units; shirt IDs must come from the viewer's frozen assignment; votes must target the current two-shirt matchup. The engine independently verifies the frozen active player, authoritative deadline, phase, assignment, immutability, and one-vote rule.

Drawing bytes do not enter WebSocket envelopes. A same-origin HTTP upload accepts only a valid room bearer session and a bounded 600×800 WebP during that player's current drawing slot. Controlled asset reads use the same non-URL credential transport and return only artwork the viewer owns, is currently assigned, or may see in the public matchup/reveal. R2 object keys and URLs never enter viewer state.

Public state contains phase/deadline/progress plus only the current anonymous matchup or attributed reveal. Private state contains only the viewer's drawing completion, own slogans, current assignment/draft, shirt completion, or vote completion as applicable. The session seed, assignments for other players, vote identities, internal drawing keys, and attribution before reveal remain server-owned. See [Shirt Fight rules](GAME_SPEC_SHIRT_FIGHT.md).

## Star Garden commands and projections

Strict `starGarden.begin`, `playCard`, `claimGoal`, `refresh`, `doneRound`, and `endRun` schemas live in shared `star-garden.ts`. Every variant includes UUID instance, bounded per-player `expectedRevision`, and `roundNumber` (0 for setup/solo, 1–6 for Cup). Effects are a strict action discriminated union with bounded target/option fields. Actor identity comes only from the authenticated seat; Begin checks the current host. Wrong phase/mode/round/instance/revision/card/targets/claim/budget rejects without gameplay mutation or RNG advancement. Star Garden cannot be host-advanced or returned to the arcade during active play.

Public state whitelists current goals, versions/mode/date/deadline, frozen roster, readiness, completed standings and at most six round reveals. Each public round reveal uses `[goalId, points]` tuples in frozen roster order, avoiding repeated seat UUIDs so even an eight-seat final `game.state` stays within 4,096 UTF-8 bytes. Stored histories retain explicit seat IDs. Private state contains only the owner's board, physical hand, revision, score/counters, budget/readiness and own pending goal. Seeds, stream states, deck order, goal queues, other players' boards/hands/actions/pending goals/points and claim coordinates never enter public or room-score projections. Cup's room-score deltas are closure-only and atomic.

Star Garden payload receipts are bounded to 50 per persisted seat and stored in an existing room_state JSON key alongside the generic ledger transaction. Identical accepted requests acknowledge without executing again, before checking the now-advanced revision; changed-payload reuse rejects. Old receipts outside the bound cannot retarget because commands retain instance/round/revision. Stale selections receive a fresh private snapshot. Due deadline transitions commit independently before rejecting late input; reconnect reconciles before snapshot and rereads metadata before activity writes. Existing message bounds, expiry and other games' command compatibility are unchanged. See [Star Garden rules](GAME_SPEC_STAR_GARDEN.md).

## Ghost Circuit

The `ghost-circuit` game projection carries the active contract identity and versions, selection revision, current execution count, first success, best rating, latest replay and completed contract IDs. The bounded `ghostCircuit.select` command identifies the target contract and versions, game instance and expected selection revision. Switching advances the revision and restores the destination contract's independent progress. Selecting a new contract spends no execution.

The bounded `ghostCircuit.execute` command identifies the game instance, active contract and versions, selection revision and expected execution count, with at most 36 route placements. The active courier may select and execute. The server rejects unknown contract versions, invalid inventory and placement, stale commands and unauthorized actors before counting. A well-formed disconnected route is a counted execution with explanatory failure events. Both commands persist state and exact-payload request receipts atomically before acknowledgement and projection.

Older Borrowed Identity rooms store the original progress as flat fields with no selection revision. They project revision zero and accept the legacy execute shape until the first switch. Selecting another contract retains the original attempts under the archive identity. Replaying never sends a command.

## Two Truths and a Lie

`twoTruths.begin`, `twoTruths.submitGuess`, `twoTruths.reveal` and `twoTruths.next` carry strict UUID instance and nonnegative integer phase nonce; guess uses an integer option 0–2. Only the current host can begin/close/advance. Generic host.advance rejects. The existing join route permits new seats only during this game’s setup (plus ordinary lobby) and rechecks admission inside the insertion transaction. Begin freezes the 1–12 connected seats and creates rounds only for matching respondents from the 1–7 record deck, rejecting zero matches before RNG or score mutation. Missing respondents are skipped. Matched seats start at 0; unmatched seats start at −1 in both game and room totals through the existing atomic scoreDelta/receipt commit. Total rounds derive from persisted rounds.length. The subject cannot vote; all other frozen seats lock one immutable guess. All eligible guesses or explicit host closure reveal and atomically award +1 for correct votes, zero otherwise. A solo subject has zero eligible guesses and waits for explicit host reveal. Existing version 1 active states continue unchanged without applying a new penalty. Instance/nonce gates reject stale actions; exact-payload bounded receipts distinguish retries from changed-payload request-ID reuse.

`POST /api/rooms/:code/two-truths/deck` accepts JSON `{gameInstanceId, phaseNonce, requestId, deck}` under a 32,768-byte streamed limit and bearer session. The versioned deck has 1–7 generic unique respondent names and each has two truths, one lie, server-only lieSource. Statement limit is 180 UTF-16 units and 720 JSON-encoded UTF-8 bytes. One validated import seals setup and increments nonce. Responses contain only accepted/status or generic errors. Concurrent replacement and stale/wrong-instance imports reject. Import receipts contain a SHA-256 digest, not deck text.

Setup public state contains readiness/names but no statements. Guessing exposes only current subject/triple, counts and scores. Private state contains only the viewer's eligibility, locked status and selection. Reveal adds the current lie option/points; final results contain standings, not the full deck. No provenance, future rounds or another player's unrevealed guess is projected. All host and ordinary viewers use the same whitelist. Worst-case UTF-8 state envelopes are tested below 4,096 bytes.


## Reindeer Dash v1

Creation optionally carries strict `reindeerSettings` before invitations: capacity
1–100, difficulty, up to ten teams, bounded bot fill target and separate allow/fill
flags. Metadata preserves those settings with a twelve-seat fallback for old rooms.
Admission rechecks human/watch seats plus racing bots inside the existing SQLite
insertion transaction. Race rooms allow late watchers, keep the racing roster frozen,
and restrict switching to other games; ordinary rooms retain their existing cap.

`reindeer.select`, `reindeer.settings`, `reindeer.begin` and `reindeer.input` carry
an instance UUID. Settings/begin require the live host; ready selections gate begin.
The shared setup planner previews exactly the same balanced human/bot assignments
that begin freezes. Settings cannot raise the creation-time admission cap. Inputs
also carry race/leg, bounded increasing sequence, normalized steer and jump. Only
the authenticated active rider may send input; input expires after250ms. Clients
keep one outstanding drive request and retain a short jump tap until transmitted.

The50ms fixed-step authority persists JSON through the existing game transaction.
A live100ms timer sends `reindeer.frame` with timestamp/phase/finish and changing
fields for at most ten teams; static member IDs/names remain in setup/reconnect
projections. The client merges frames only into the matching instance and rejects
older timestamps. One-second alarms restore neutral unattended progression after
hibernation/eviction, including one recovery delay for each crossed obstacle.
Rejected commands cannot rewind elapsed progress. Equal canonical course distance,
instantaneous progress-preserving leg transitions and actual-member leg allocation
preserve fairness for unequal teams. Completion retains final splits/placements;
same-room rematch creates a fresh instance and preserves configured settings/seats.
