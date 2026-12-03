# Reindeer Dash — frozen contract and execution record

## Original request and authority

Canonical source: owner request and mounted-rider corrections in Codex chat
`01a23a24-9e01-7253-a3d1-b553057e223b`. The owner requested “I want you to build my
first video game” and approved the supplied direction with “Yes, use this look.”
The primary `/root` supplied the direct Work-authorized handoff to sole implementation
owner `/root/implementation` (native `pw_worker`), on `codex/reindeer-dash`, base
`6085f50`. PR: [#53](https://github.com/MyCassadaga/arcade/pull/53). No GitHub issue was posted; none was requested. The primary owns asset
sourcing, runtime validation and release/review coordination. This local record is
the canonical continuation record until linked into an owner-authorized tracker.
No push, publication, production or release action is authorized in this lane.

## Compact scope contract

1. A realistically detailed mounted Christmas relay, behind the rider, on one
   complete snowy mountain/frozen lake North Pole course. Auto-forward; arrows/A/D
   steer; Space jumps; large simultaneous multi-touch controls. Jump/dodge presents;
   falls delay recovery. No geometric character stand-ins or flat character art.
2. Lily (girl, long blond hair, blue eyes), Audrey (girl, brown hair/brown eyes),
   John (boy, brown hair/brown eyes), Bob (boy, blond hair/blue eyes); recognizable
   features regardless of clothing, equal stats, duplicate choices allowed. Four
   mounts: Peppermint Bark (brown, dark antlers, Christmas lights), Snowball (white,
   black antlers, hanging lanterns), Smores (light brown, dark antlers, candy canes),
   Rainbow (rainbow coat, light undecorated antlers, rainbow trail only jumping
   presents). Outfits alternate green/red with matching saddles: five of each on
   a full ten-member team.
3. Maximum ten teams of ten, balanced human allocation; configurable room capacity
   1–100 including watchers and computer riders; separate allow/fill bot settings.
   Legacy rooms remain capped at twelve. Players use non-personal display names;
   no accounts or personal information collection.
4. Unequal teams cover identical total course distance divided by actual member
   count. Instantaneous progress-preserving moving handoff, overlapping rider
   exchange and one candy cane per team in the active hand. No time penalty.
   Disconnect means neutral auto-run with the same falls/recovery as unattended
   play when bots are off; reconnect retains identity and state.
5. Title/create/join, host settings, selections, waiting/readiness, synchronized
   countdown, racing, waiting team view/standings/progress/order/near-turn notice,
   own view at turn, spectators, and three shared course difficulties varying speed,
   spacing/density/pattern. Centered golden snowflake medal on a chain for the player’s finished team while
   other teams finish; final placements/time/member leg splits and same-room rematch.
6. Incremental delivery: first playable single-rider obstacle course, selections,
   relay, bots, multiplayer/spectators/difficulties/results, then polish/load.
   No extra courses, collectibles, special abilities, accounts, purchases or deploy.

## Visual fidelity contract

Approved reference opened by the implementation owner:
`visuals/lily-peppermint-bark.png`. Preserve the prominent naturally proportioned
mounted rider/reindeer in the lower foreground, visible limbs and saddle; rider
slightly left of center with the path opening ahead, gifts physically grounded
on a groomed snowy track, pine forest at left, reflective frozen lake to the
right and layered jagged snowy mountains. Preserve long flowing blond hair, green
embroidered Christmas clothing and saddle, leather tack, brown fur, branching
antlers with glowing holiday lights and a single red/white candy cane in hand.
The light is cool snow/blue distance with warm pink late-day sky and gold rim
light, reflective lake, believable shadows and festive cozy alpine atmosphere.
UI uses quiet ivory/forest/gold framing, readable serif title and restrained HUD;
it must not dominate or substitute for the scene. Camera follows behind, looking
forward with a readable obstacle horizon. Natural mounted run/jump/fall/recovery,
hair/clothing and handoff movement require actual playback validation.

Target desktop 16:9 and phone portrait/landscape responsive views. Responsive
camera framing and reduced distant scene density are tolerated; replacing the
prominent anatomical meshes, flat illustrations, changed rider/animal proportions,
forest/lake composition loss, or mismatched features/materials are not tolerated.
The approved alpine-horizon plate may support distant scenery behind real 3D
terrain/course/forest/presents/mounted actors. Supplied asset GLBs and real runtime
captures remain required evidence; compilation does not establish visual success.

## Execution record — frozen approach

Design source: native Astra designer `/root/design`, dispatched by primary `/root`;
the primary supplied the selected design and confirmed fairness amendment in its
handoff. Single implementation owner `/root/implementation`. Risk HIGH for shared
protocol, room capacity, concurrent input, persisted game JSON, deadlines/recovery.
Final review is coordinated separately by the primary; no self-review claim.

Reuse the existing TypeScript/npm, React/Vite, Worker, SQLite room Durable Object
and WebSockets. The shared v1 fixed-step engine is authoritative at 50 ms. A single
versioned deterministic course/difficulty stream applies to all teams. At most ten
team race states exist; the renderer caps mounted actors at ten including temporary
exchange partners. Race settings/capacity are created before invitations, persisted
in room metadata/game JSON and retain twelve-seat fallback for historical rooms.
No new backend, transport, store, Worker binding or SQLite table is introduced.

The room sends compact timestamped race frames at most 10 Hz during connected
play. Full roster/settings projections occur at setup/reconnect, not per-frame.
One-second Durable Object alarms are the recovery fallback when no live timer
runs; overdue fixed steps restore neutral progression, falls and finish state.
Inputs are bounded, sequenced, current-instance/race/leg-only, expire after 250 ms,
and are accepted only from the active authenticated rider at bounded rate.
Writes commit before broadcasts; accepted/rejected actions cannot rewind elapsed
race progress. Existing host/session controls and other games retain their paths.

Affected paths: shared protocol/catalog/reindeer types; game-core-compatible game
module/course/tests; Worker registry/room model/room DO/create endpoint; existing
React entry/API/socket/game dispatch plus game-specific screen, renderer and CSS.
Three.js is necessary for the owner-required detailed 3D scene; GLTFLoader,
SkeletonUtils and AnimationMixer consume supplied rigged models. No runtime third
party API or external provider is added.

Asset interface from primary: `/reindeer-dash/models/{peppermint-bark,snowball,
smores,rainbow,lily,audrey,john,bob}.glb`, natural clips Idle/Run/Jump/Fall/Recover/
Handoff/Finish, forward -Z, mount origin ground, elf origin seated pelvis,
SaddleSeat and BatonGrip anchors, neutral Outfit/SaddleBlanket tintable materials.
Missing models are shown as an explicit loading gap; no character substitutes.

## Evidence and invalidation index

Candidate: `codex/reindeer-dash`, base `6085f50`; implementation/source commit
`4bd251bbbabfabe8e0ab18f35a4550ac9197f948`, followed by the bounded matching-drive
error handling, duplicate-rank correction and bounded jump-edge retry plus this record. Primary owns the
final commit and exact-SHA review of [PR #53](https://github.com/MyCassadaga/arcade/pull/53).
No implementation owner review, CI or release approval is claimed here.

| Evidence | Result and footprint |
| --- | --- |
| E1 — focused unit checks | **72 passed / eight files**, followed by **22 passed / two affected client files** after the additional jump-edge regression (other footprints unchanged): authoritative game rules; selected-rider controls/readiness; App entry; socket state; shared protocol; room model; posed preview/continuous handoff math; actual GLB binary rig bindings. Command: `npm run test:unit -- packages/games/src/reindeer-dash/index.test.ts apps/web/src/games/reindeer-dash/assets.test.ts apps/web/src/games/reindeer-dash/presentation.test.ts apps/web/src/ReindeerDashScreen.test.tsx apps/web/src/App.test.tsx apps/web/src/useRoomSocket.test.ts packages/shared/src/protocol.test.ts apps/worker/test/room-model.test.ts`. Local logs: `.wrangler/reindeer-qa/unit.log` and `.wrangler/reindeer-qa/client-final.log`. |
| E2 — Worker integration | **Five passed**: capacity/legacy compatibility, 100 authenticated seats and ten active input streams, host/active-leg authority, durable recovery/rematch, and terminal results published by quiet reconciliation. Command: `npm run test:worker -- apps/worker/test/reindeer-dash.integration.test.ts`. Local log: `/tmp/reindeer-worker.log`. Reused for the final client-only corrections: Worker/core/protocol/dependency footprint is unchanged. |
| E3 — rapid candidate checks | `npm run typecheck` and `npm run lint` **passed**; logs under `.wrangler/reindeer-qa/`. Worker dry-run build **passed** and produced the isolated artifact used below. The final current-SHA broad build/test authority remains required CI. |
| E4 — real 100-WebSocket race | **PASS, 89.635 s**, with no fixture or time acceleration: 7,820 inputs, 105 expected transition/stale rejections, 79,300 delivered frames, maximum 3,414 bytes. All 100 rider identities and all 100 legs observed; all 100 clients received results and entered fresh same-room rematch. All ten teams finished at 79.700 s with identical held inputs. [Full result](evidence/load-results.json); [source/artifact hashes and environment](evidence/load-source-hashes.json). Procedure: `node scripts/reindeer-dash-load.mjs http://127.0.0.1:8881` against a frozen external Wrangler dry-run copy with fresh local state and observability disabled. Script permits loopback targets only. |
| E5 — actual visual/motion QA | Primary owns the portable files under `evidence/`, latest Chrome relay walkthrough, desktop/phone/tablet captures and comparison against the opened approved concept. The worker opened the reference and actual captures during corrections. New rig bindings and rendering changes invalidate older rigid-leg/camera/material captures. Functional checks do not establish visual acceptance. |
| E6 — required CI and independent review | Pending primary coordination on the final exact candidate SHA. No fabricated CI URL or self-review substitute. |

The earlier live-source load confirmation was interrupted by two recorded Wrangler
reloads and is **not** a current PASS. The frozen run removed that invalidation
source and completed. Its Worker/core/lockfile hashes match the source commit;
subsequent alert/rank changes affect only the client, so its transport, physics,
capacity, persistence and terminal/rematch evidence remain valid.

Engine/protocol/Worker changes invalidate affected E1/E2/E4 evidence; asset,
rendering, layout or client-state changes invalidate affected E5 captures. Build
or dependency changes invalidate affected checks and CI. Unchanged evidence keeps
its original identity; a new commit still requires current-SHA CI and independent
review.

## Bounded corrections and continuation

- Dedicated race-room metadata preserves the 1–100 creation cap while regular
  twelve-seat rooms can return to other games; other games keep existing admission.
- A quiet input/reconnect reconciliation can finish a race before the next timer.
  Terminal transitions now publish immediately after persistence, preventing a
  permanently missing scoreboard. The direct DO regression covers that ordering.
- Shared 900 ms / 1.6 m jump physics samples altitude and interpolated lane at the
  actual obstacle crossing, using obstacle dimensions and common mount clearance.
  Late takeoff and landing collide; an apex clears. Human and bot stats are equal.
- A short touch/Space edge retries for at most 280 ms until the same rider/leg
  reports a newer authoritative jump. Blur, control changes, airborne/fall state
  or expiry clear it; one tap cannot trigger another jump after landing. A sent
  request alone does not count as applied. One outstanding drive bounds input
  backpressure. Only expected stale/not-active errors for that exact drive
  are quiet; setup, unknown and access errors remain visible. Ordered standings
  retain one visible rank. Primary reported the latest real Chrome walkthrough
  passed the alert/rank corrections; the final jump-edge client regression passed
  afterward. Server, physics and load-test footprints remain unchanged.
- Rendering preserves single/array GLTF material shape and uses dedicated React
  canvas hosts. Actual posed visible mesh bounds exclude hidden attachments;
  one scissored portrait in the same renderer makes face/hair/eyes inspectable.
  The next two pairs preload and one cane follows a continuous moving-hand arc.
  Five visible teams plus exchange partners remain within ten mounted actors.
- The approved alpine composition uses supplied natural 3D models, a groomed
  curved course, scattered layered spruce/outcrop pools, mapped distant shoreline,
  and a physical ice plane projecting softened mirrored mountain/forest imagery.
  The selected approach avoids an extra reflection render/context. The primary
  corrected the mount meshes themselves; binary asset tests verify weighted
  animated limbs/head on all coats and each elf's own body/clothing rig.

Implementation is stable for primary candidate staging and independent HIGH
review. Only the worker's isolated 8879/8881 test servers were stopped; the primary
interactive 8787 preview was left running. No pushes, merges, publication,
production access or deployment were performed by this lane. Resume this same
implementation owner for bounded review corrections; do not reopen settled scope.
Final visual acceptance, current-SHA CI and separate independent review are still
primary-owned gates, not worker completion claims.

Run cost: one native `pw_worker` implementation lane; designer invoked by primary;
no reviewers invoked here. Focused checks repeated only after their source changes;
one live-source load was invalidated by reloads and replaced with a frozen run.
Tokens/cost and effective runtime model metadata were not exposed; unmeasured.
