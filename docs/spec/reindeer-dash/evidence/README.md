# Reindeer Dash playtests

[The approved design image](../visuals/lily-peppermint-bark.png) shows Lily riding Peppermint Bark. The remaining images and videos here come from the running browser game. The game renders rigged 3D models and the course locally. The room server owns obstacle clearance, recovery time, baton ownership, member splits and the finish order.

## A full room of 100 players

The December 3 test used 100 simultaneous native WebSockets connected to a frozen local build of the Cloudflare Worker and its Durable Object. Each rider used the ordinary anonymous join and reconnect protocol. All ten teams finished, all 100 members took their turns, and every client received the scoreboard with all ten teams and all 100 section times. All 100 then entered another race setup in the same room. The check ran in real time for 96.207 seconds including setup and rematch. It delivered 66,600 race frames, with the largest at 3,414 bytes. The same rules applied to every team. Differences in the timing of client inputs produced finish times of 79.700 and 81.450 seconds.

The [run output](load-results.json) and [environment and source fingerprints](load-source-hashes.json) record the tested backend at `df94d1101a9fb865e8bed49c8138a7324312a203`. The driver is `scripts/reindeer-dash-load.mjs`. With a local Worker running, use `npm run test:reindeer-load` or pass another loopback address. The verification used fresh local storage and an immutable dry-run bundle to prevent development reloads during the race.

## Room recovery and player controls

Two real Chrome sessions tested a new rider joining while the host was already ready. The roster updated immediately and the countdown was disabled. The host confirmed Hard difficulty and two teams, then disconnected. After the ordinary host-transfer grace period, the second player inherited the confirmed settings. The original player reopened the saved room, recovered the same seat as a guest, and left during the race. The remaining player's race continued with the same game instance and advancing progress.

Seven brief, grounded Spacebar presses at separate points on Easy each produced a new airborne state on the server. Six took one outbound sample and one took two. One earlier startup walkthrough missed two inputs before instrumentation. The instrumented desktop run, this seven-press run and the touch tests confirmed applied jumps.

## Rendering and motion

The Mac used its Apple M1 Pro GPU, local Wrangler, Node 22.22.2, Three.js 0.187.0 and WebGL 2. The character selector shows the whole mount and a close-up of the chosen elf. A binary rig test verifies that each mount's moving limbs and head deform its visible body, and that each elf's clothes and body use its own rig. Capture and playback exercise the ordinary game controls. The desktop and tablet-sized browsers use hardware rendering on the Mac. Physical tablet performance is still unmeasured because a device was unavailable.

## Watching a relay from two devices

Two Chrome sessions, two additional anonymous WebSocket riders, and four computer riders filled two four-member teams. One browser controlled Lily and Peppermint Bark. The waiting teammate selected Audrey and Snowball. The waiting view gave advance notice, switched control on the handoff and returned to the team view after the player's section. The leading team saw its medal while the other team was still riding. Both screens showed the final times and the host started another race with the same room code. The walkthrough recorded no browser errors. [Handoff recording](relay-handoff.webm) · [Upcoming turn](tablet-next-rider.jpg) · [Rider's turn](tablet-your-turn.jpg) · [Winner's medal](team-medal.jpg) · [Final scoreboard](final-scoreboard.jpg).

## Collision playback

Each recording follows a solo racer on the real course with neutral controls. One confirmed impact moves the struck parcel aside, shows the mount fall once, completes recovery, then resumes forward progress. Nearby intact presents stay upright. The waiting period is 1.2 seconds on Easy, 1.5 seconds on Medium and 1.8 seconds on Hard. Multiple falls in one recording correspond to successive presents. The short [desktop gallop](desktop-motion.webm) is a three-second excerpt from the Easy recording. [Easy](fall-easy-sequence.webm) · [Medium](fall-medium-sequence.webm) · [Hard](fall-hard-sequence.webm).

The wide-screen race presentation uses source commit `cde34939262244791108c91f0fbc39ebf34c5eaa`. Its camera uses the size of the mounted model, its trees have near and far meshes, and the renderer can reduce pixel density when frame times stay high. The four selector portraits and host-transfer walkthrough used the same models and UI at `df94d11`. The later race-scene change did not touch their renderer or the room-selection code.

## Five-second rendering samples

Each sample counts browser animation frames while riding. Canvas sizes are the actual drawing buffers at the end of the sample. The game adapts its rendering resolution, so two browsers at the same viewport can finish at different sizes. These samples share the host Mac and its workload.

| Browser on this Mac | Viewport | Drawing buffer | Frame rate | 95th percentile interval |
| --- | --- | --- | --- | --- |
| Chrome desktop | 1440 × 900 | 1092 × 510 | 42 fps | 33.4 ms |
| Chrome tablet touch | 1024 × 768 | 766 × 397 | 50 fps | 33.4 ms |
| Chrome phone touch | 390 × 844 | 334 × 544 | 60 fps | 16.7 ms |
| Chrome portrait tablet touch | 768 × 1024 | 667 × 700 | 60 fps | 16.7 ms |
| WebKit touch | 1024 × 768 | 902 × 468 | 36 fps | 56.0 ms |
| Chrome tablet touch at 2× pixel density | 1024 × 768 | 1010 × 524 | 31 fps | 66.7 ms |

Keyboard and touch checks observed movement in the authoritative race frames. On all four Chrome touch profiles, the harness placed two fingers on the visible controls during an eligible part of the course and confirmed both a new jump and lateral movement. A tap during a fall does not start a jump. WebKit exercised a touch jump and keyboard steering. For visual comparison, open [the racecourse](desktop-course.jpg), [the tablet controls](tablet-race.jpg) and [the double-density tablet view](retina-race.jpg).

## Portrait obstacle visibility

The earlier oblique camera hid the route on a narrow screen. The updated portrait camera sits higher behind the mounted rider. In the 390 × 844 phone playthrough, Lily steered around the present at 140 m, returned to the middle lane, and jumped over the next center-lane present at 230 m. The server recorded the clearance. The video includes the centered red gift coming into view before the jump. The portrait tablet playthrough used Bob and Rainbow at 768 × 1024. Both profiles confirmed simultaneous touch steering and jumping. [Approaching the present](phone-approach.jpg) · [Full touch playthrough](phone-obstacles.webm) · [Portrait tablet course](talltablet-race.jpg).

The portrait runs used Three.js presentation source SHA-256 `2802d0c684ffa4e27369edc6e26b60be00f3c3dcd70ce5d7afdec0c536f12ca7` and scene SHA-256 `29c918c97866be1fce47336d00e1569203f82f435c4518ef257235c72d92626c`. The wide-screen branch still matches the tested camera positions. The portrait change does not affect authoritative simulation, the relay protocol or the 100-player load result.
