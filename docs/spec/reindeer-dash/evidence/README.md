# Reindeer Dash playtest evidence

The artwork in [the design reference](../visuals/lily-peppermint-bark.png) was approved by the game designer. The images and video in this directory are captures of the running browser game. The desktop used local Wrangler, Chrome, WebGL 2 and Metal on an Apple M1 Pro, with a 1440 × 900 browser viewport. Rooms and names used during playtesting were temporary.

## Multiplayer

Use Node 22, run `npm run dev` from the repository root, then run `npm run test:reindeer-load` from a second terminal. The harness accepts loopback HTTP addresses and drives the real Worker and Durable Object through the ordinary anonymous room API and native WebSockets. It checks ten teams, all one hundred individual legs, each member's split, identical scoreboard delivery, frame size and a rematch on the same connections.

The first complete test exposed a missed final broadcast when the last finish occurred while processing player input. The corrected server publishes the terminal state from that path, with a separate deterministic regression in the Worker suite. A subsequent 100-player run completed in 72.253 seconds, with 62,800 compact frames delivered, a maximum frame size of 3,414 bytes and 100 clients receiving the scoreboard and entering the rematch. That run preceded the adjustment to jump clearance.

## Art, motion and controls

The release candidate uses locally rendered, individually rigged elf and reindeer meshes. The character selector permits any rider/mount pairing. A programmatic rig check complements the captures because an animation clip can exist without its mesh following the bones. Frame-by-frame playback exposed that problem in the early deer export. The corrected coats, antlers and guard hairs are weighted to the same skeleton as the animated saddle and tack.

The desktop walkthrough exercised ordinary room creation, selection, readiness, countdown, steering and jumping. Motion captures sample the actual Three.js canvas. Reported frame rates measure animation callbacks over five seconds of live riding and are specific to the device, viewport and browser used. A physical tablet was unavailable for this session.

## Device walkthroughs

| Browser | Viewport | Race canvas | Five-second rate | 95th percentile frame interval | Input exercised |
| --- | --- | --- | --- | --- | --- |
| Chrome on Mac | 1440 × 900 | 1285 × 600 | 60 fps | 16.7 ms | Keyboard steering and jump |
| Chrome on Mac with emulated tablet touch | 1024 × 768 | 902 × 468 | 60 fps | 16.8 ms | Two simultaneous touch points for steering and jumping |
| Chrome on Mac with emulated phone touch | 390 × 844 | 334 × 544 | 60 fps | 16.8 ms | Two simultaneous touch points for steering and jumping |

These three samples used one browser at a time on the Apple M1 Pro. Server frames confirmed lateral movement and airborne time after the corresponding inputs. The measured GPU was the Mac's Metal renderer in every case.

The selector captures show the rendered mount beside a close-up of the selected elf. The relay walkthrough used two actual browsers, two additional anonymous socket riders and computer riders in the remaining slots. A waiting teammate saw the approaching-turn notice, received the cane, became the active rider and later watched the next teammate. The leading team's medal appeared while the other team was still racing. Both browsers returned to character selection for the rematch.

The desktop, tablet-sized, phone-sized and character-selection captures from the final art walkthrough correspond to source commit `4bd251bbbabfabe8e0ab18f35a4550ac9197f948`. The environment used Node 22.22.2, Wrangler 4.125.0, Three.js 0.187.0, macOS 26.5.1 and Chrome 158.0.8127.91. The source commit includes the lockfile and art binaries. Later corrections to suppress expected handoff input errors and display a single scoreboard rank affect the relay UI captures. The isolated single-rider performance samples and selector geometry do not depend on either change.

## Final collision and load verification

After jump clearance was tied to the visible trajectory, a second real-time load run used an immutable local Worker bundle on loopback, fresh Durable Object storage and 100 WebSocket clients. All 100 took a leg, received all ten completed team records with ten splits per team and returned to a new selection in the original room. Identical held controls produced identical 79.700-second team totals. The test delivered 79,300 frames, with a maximum frame size of 3,414 bytes. The full run, including setup and rematch, took 89.635 seconds. [Run output](load-results.json).

An intervening attempt was interrupted when the local development server reloaded while tests were running. It timed out waiting for a command acknowledgement. The immutable bundle removed the live-reload dependency for the successful final run.

A separate run in Playwright WebKit on the Mac used a 1024 × 768 touch viewport. The game rendered the 902 × 468 canvas and completed selection, countdown, steering and jumping. That five-second sample measured 60 fps with an 18 ms 95th-percentile interval. An earlier warm-up tap failed to produce an airborne server frame. After the bounded input retry correction, the first tap produced airborne frames in both Chrome and WebKit. In the final WebKit trace the same brief gesture sent two samples before the server confirmed a single takeoff. The final Chrome tablet sample recorded 60 fps with a 16.7 ms 95th-percentile interval. The tablet and WebKit images include this final correction. This was a desktop WebKit engine test.
