# Dino Odyssey miniature adventure

Issue [#51](https://github.com/MyCassadaga/arcade/issues/51) is the canonical owner
request, eighteen-part contract and execution/design record. This document describes
the implemented content and interaction map; it does not replace that contract.

## Visual reference and fidelity contract

The owner explicitly selected **Use my written direction** instead of concept art.
The approved reference is the original Dino Odyssey brief preserved in issue #51:
polished blocky voxel 3D, recognizable animated dinosaurs, jungle vegetation,
mountain, water, caves, structures, vehicles and luminous magical crystals. No
raster concept image or separate character sheet was supplied or approved.

The miniature implementation preserves these concrete attributes:

- A navigable third-person island with an unobstructed explorer and recognizable
  friendly creature near the starting camp; terrain, jungle and mountain form the
  world composition. The first-person camera remains an explicit player choice.
- Distinct articulated silhouettes: Pteranodon wings, beak and crest; small slim
  Velociraptor; heavy T. rex head and hind legs; Triceratops frill and three horns;
  Spinosaurus sail; elongated Mosasaurus with flippers and tapering tail.
- Voxel-shaped wood, sandstone, foliage, layered rock, beach sand and water depth,
  with a restrained pixel surface texture. Crafted structures and vehicles use the
  same geometry and material language as the island.
- A warm explorer outfit and readable natural greens, ochres and blue-green water;
  emissive crystal clusters punctuate caves and discovery sites. Daylight and
  shadows establish volume; the alien planet uses a distinct poisonous violet sky.
- A quiet field-journal UI with serif headings, paper surfaces and compact readable
  controls. The world remains the main element. Touch movement sits at the lower
  corners; fine-pointer desktop play uses keyboard/mouse.
- Walk cycles, moving tails, wing motion, a visible rival on each ordered race,
  moving rock hazards and weather. Time freeze holds hazard/NPC motion while
  explorers retain movement. Reduced-motion preferences suppress decorative
  idle animation while intentional movement remains playable.

The targets are desktop 1440×900 and phone 390×844. Phone may crop the peripheral
world through the responsive perspective camera and place the journal below the
viewport; it must preserve visible player, usable touch controls and readable
health/actions. Small authored geometry and one compact biome per system are
intentional scale differences from a future standalone game. Generic cube avatars,
flat color alone, hidden characters, nonfunctional cages or still images alone do
not establish visual acceptance. Actual runtime captures and playback are recorded
in issue #51 and its candidate evidence index.

## Content and normal play

The six introductory quests are human-achievable. Use the journal's coordinates
and map to find each place. Gather Lucky Sticks and initial quarry stone, craft a
pickaxe/axe/sword/shovel/hoe, and craft the morphing tool. The pickaxe supports
continued quarry gathering; the axe clears the rescue log or cedar, sword defends,
shovel digs sand and buried crystals, and hoe produces fruit from island soil.
The camp waystone heals and establishes the safe respawn point. Hostiles cannot
pursue or damage explorers within six units of camp.

Rescue the Pteranodon hatchling after clearing its log; jump the ordered amber hurdle course
for Velociraptor; repel the red raider for T. rex; feed Triceratops; find and return
the Spinosaurus egg; complete the retryable 20-second human blue-buoy sprint for Mosasaurus. Hostiles return
after a short simulation-time retreat so another explorer can complete combat.
Unlocked forms remain individual. The morphing tool's six caged pictures show locks
and powers; human form is always available.

Pteranodon rises above obstacles, Velociraptor runs and jumps farther, T. rex breaks
boulders/cedar, Triceratops charges through thorns, Spinosaurus walks and dives, and
Mosasaurus reaches the deep cave. Magic discoveries include cave, buried crystal,
mountain chest, guarded jewel and deepwater jewel. Transformation challenges award
additional crystals. A Healing Crystal restores 35 HP; a Time-Freeze Crystal is
reusable with recharge. A Crafting Jewel makes all catalog recipes available without
material cost and converts the submarine at coastal Star Launch.

Construction uses one bounded shared placement system, with owner-only removal and
returned material. Wood, stone, glass, lamps and cages can form houses, shelters,
habitats, headquarters, tracks or obstacle courses. Each placed block collides. Descending players land on block and hurdle tops,
can run off a supported surface, and meet the underside of constructed roofs.
The prototype allows at most 96 blocks rather than an unbounded voxel sandbox.

Land, air and sea races share ordered checkpoints, simulation timing, visible
opponents, completion and a best time for the current race. They require matching
forms. Board a boat, submarine or friendly Triceratops near its authored position.
Boats/submarines stay in coastal water. Convert the submarine near the coastal
launch, unlock all six forms, then travel to Viridia. Park the ship to explore;
interact near it to reboard and return. Poison air, weather, a moving rock hazard and
a giant hostile dinosaur make freeze, healing, flight and combat useful there.

## Controls and isolation

WASD/arrows move; Shift runs; Space jumps/rises; Q dives; drag looks; E interacts;
F defends; V changes camera. Touch provides equivalent directional, run, rise/dive,
interaction and defense controls. Each pointer owns its input; releasing a jump or
vertical finger preserves another finger's movement/run input. Short touch jumps
latch until the next accepted intent command. Journal, crafting, morphing, building, magic and
travel controls remain available through labelled tabs.

Direct solo launch uses the same pure rules with versioned, validated browser
storage and a previous-valid backup. It rebases clocks on load: no offline movement,
damage or weather. Storage failures and recovery are visible. It is a single-device
save, not an account or cross-device service.

Multiplayer uses authenticated Team Arcade rooms and their existing 12-hour expiry.
Friends join the lobby before the host starts. The default small party limit is
four, configured by `DINO_DEFAULTS.maxPlayers`. The server owns positions, health,
quests, inventory, unlocks and builds. Shared NPC substeps consider all connected
rostered seats with gameplay intents in the preceding 750ms, on each destination,
and choose nearest targets with stable player-ID ties. They never use the command
sender as the target population. Stale/disconnected seats accrue no offline damage. Clients send bounded intent and monotonically
sequenced actions, never authoritative coordinates. No new storage/provider or
perpetual server alarm is introduced. The visible client sends simulation inputs
while moving or while an active encounter/race/hazard/health recovery needs time;
a safe, healthy idle camp sends none. Stationary uncovered mountain weather and
moving-hazard paths continue simulation even before damage occurs. Zero-input simulation does not renew client
inactivity deadlines, server player activity or room expiry.

The explicit Designer Lab route uses a separate browser save key, no room socket,
and no lab command in the multiplayer protocol. It supplies individual/all unlocks,
resources/morpher/magic, health, teleport, each race, vehicles, planet and lab-only
reset. Freeze duration/recharge and crafting cost are tunable there. Lab edits never
enter ordinary progress.

## Source and validation map

- `packages/shared/src/dino-odyssey.ts`: strict command schemas and view/state types.
- `packages/games/src/dino-odyssey`: data, state, actor movement/hazards, shared NPC
  simulation, evolving-exposure eligibility, interactions and
  command dispatch; deterministic and independent of browser/Worker APIs.
- `apps/worker/src/game-registry.ts`: existing typed registry/DO persistence adapter.
- `apps/web/src/dino-odyssey`: lazy-loaded world/art, responsive controls, local save
  validation/backup and isolated designer tooling. Exposed terrain faces and static
  prop batches avoid enclosed-cube draw costs; articulated creatures use per-material
  instances while retaining their animation skeletons. Offscreen/hidden rendering
  pauses; software renderers use bounded resolution, textured diffuse lighting and
  no dynamic shadow pass. All six live-model portraits share one cached offscreen
  renderer. These are rendering adaptations, with unchanged authoritative state.
  Authored meshes are source assets;
  no purchased or externally licensed art is used.
- `packages/games/src/dino-odyssey/index.test.ts`: rules, independent unlocks, powers,
  costs/build ownership, safe camp/respawn, shared freeze clock, vehicles/space and races.
- `apps/web/src/dino-odyssey/touch-controls.test.ts` and `terrain-art.test.ts`: independent
  pointer release/jump edges, exposed-face budgets and static batching exclusions.
- `shared-simulation.test.ts` and `build-layer.test.ts`: reversed/staggered sender
  order, encounters on both destinations, inactive bounds, destination-aware jumps,
  stationary exposure and unchanged-array build geometry across a round trip.
- `apps/web/src/dino-odyssey/storage.test.ts`: version/bounds/nested validation,
  backup recovery, denied storage and no offline damage.
- `apps/worker/test/dino-odyssey.integration.test.ts`: room authority/projections,
  atomic persistence/idempotency, eviction recovery, stale/lab rejection and party cap.
- `tests/e2e/dino-odyssey.spec.ts`: actual local/browser/touch controls, reload, caged
  portraits, Designer Lab isolation and representative form/build/race/planet actions.

Rules tests do not substitute for normal browser playthrough or visual/motion
acceptance. Candidate checks, inspection identities, artifacts and remaining gaps
belong in issue #51's evidence/continuation record.
