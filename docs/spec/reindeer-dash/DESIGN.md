# Reindeer Dash — frozen contract and execution record

## Original request and authority

Canonical source: owner request and mounted-rider corrections in Codex chat
`01a23a24-9e01-7253-a3d1-b553057e223b`. The owner requested “I want you to build my
first video game” and approved the supplied direction with “Yes, use this look.”
The primary `/root` supplied the direct Work-authorized handoff to sole implementation
owner `/root/implementation` (native `pw_worker`), on `codex/reindeer-dash`, base
`6085f50`. No GitHub issue was posted; none was requested. The primary owns asset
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

The room sends compact timestamped race frames at at most 10 Hz during connected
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

- E1: focused `packages/games/src/reindeer-dash/index.test.ts`: deterministic
  difficulties, 100-rider/ten-team bounds, unequal-team finish equality, split
  accounting, chunked/evicted neutral recovery equality, active-input stale/flood
  rejection, bot/watcher capacity, readiness and strict protocol.
- E2: `apps/worker/test/reindeer-dash.integration.test.ts`: existing 12-seat rooms,
  configured room caps/invalid settings, 100 WebSocket seats/compact frames,
  host-only settings, immutable admission cap, active rider input, eviction/recovery,
  identity retention and same-room rematch.
- E3: typecheck/lint/build — record command outcomes in continuation below.
- E4: actual desktop/phone captures and motion comparison against opened reference:
  pending primary validation and asset delivery. No visual PASS is claimed.
- E5: required CI and independent HIGH final review: pending primary coordination.

Engine/protocol/Worker changes invalidate E1/E2 as applicable; rendering/assets/UI
changes invalidate affected E4 captures; dependency changes invalidate affected E3
and CI. Unchanged evidence is reused, with its original candidate footprint.

## Bounded corrections and evidence

- Primary runtime findings: first capture `/private/tmp/rdart/first-course.png`
  exposed missing actor faces (single GLTF material wrongly converted to an
  ungrouped array), a second check exposed React clearing an imperative canvas
  when a loading string became empty. Corrected material-shape preservation and
  dedicated always-mounted canvas hosts; no visual PASS inferred.
- Compared first actual capture side by side with the approved reference. Removed
  occluding procedural mountain walls and cone-stack trees; integrated supplied
  alpine horizon, natural instanced spruce, PBR snow, low banks, groomed/hoof-marked
  curved track, a genuinely reflected lake, closer offset chase camera and warm
  village. Scenic curvature maps the same canonical progress/lane for every rider
  and obstacle and leaves collision authority unchanged. New captures required.
- Primary clarified the existing finish-medal requirement: center the own finished
  team’s medal/chain until all teams finish. Added the supplied transparent medal,
  named team assignments and own order before countdown, actual selected GLB
  preview, and shareable artwork title/create/join path `/reindeer-dash`.
- E1/control evidence: ten focused engine/control tests passed; E2: all three real
  Worker tests passed including 100 simultaneous WebSocket seats and compact
  frames under4KiB. The initial load run identified repeated static member IDs in
  frames (~6.2KiB); the corrected transport retains membership in setup state and
  sends only changing fields. No assertion was weakened.
- Directly affected entry/protocol/room model plus game/control tests: 36 passed.
  Catalog expectation was updated to include the authorized public game.
- Typecheck passed; lint passed before the final input-backpressure regression and
  scenery update. Final checks are pending below. CI/review stay with the primary.
- Drive requests now allow only one unacknowledged input, expire server-side after
 250ms, and do not multiply 10Hz frame fanout. Three.js is lazy-loaded only for
 previews/racing and leaves other games’ initial runtime independent of its chunk.

## Continuation

Implementation is in progress on the authorized worktree. Assets, real runtime
QA, required CI and independent review remain external to this implementation
lane. No release-ready or product-complete claim is made. Primary may continue
local preview validation, supply final assets and request in-scope corrections.
Role invocation count in this lane: one native pw_worker. Designer invoked by
primary; review not invoked here. Cost/tokens not exposed; unmeasured.
