# Penguin Panic · Holiday event

**Start with [the look and PixelLab artwork](DESIGN.md).** The [technical plan](TECHNICAL_PLAN.md) covers the separate event entry, host and player sessions, reconnects and capacity checks.

**The pitch** — You have 15 seconds to pick an iceberg. Everyone else is choosing in secret. The most crowded one sinks. Last penguin standing wins.

## The party

The organizer needs a low-prep holiday game for a Zoom party within a three-hour window. In their words, “UP TO 100 to start thegame ... not required 100” and “I should be able to join the game and play on my phone as well”. The shared computer is the stage. The organizer’s phone takes one ordinary player seat. All players use a browser, with no account, install, special controller, audio or prior knowledge required.

### Host script

> Open the link in chat or visit /holiday and enter the code on screen. Use a name we'll recognize. Tap the iceberg you think everyone else will avoid. You can change your mind until time runs out. The busiest iceberg sinks. If several are equally busy, only one goes under. This first round is practice, so everyone gets a second chance!

1. Open **/holiday → Host Penguin Panic** on the shared laptop. Share just that browser tab. Copy the player link into Zoom chat. Join on your phone before the room fills. The lobby shows connected names and a count out of 100.
2. Choose **Start practice** with at least two connected players. Show the same board, 15-second clock, secret picks and reveal as live play. Announce who *would* have gone swimming. Nobody is eliminated. No practice choice or miss carries forward.
3. Hold on **Practice complete**. Late arrivals can join before **Start game**. A new arrival during practice waits for the live start. Show who is connected and who will be left out. Freeze the 2–100 connected players at live start. Never wait for 100. A fresh join after that sees “Game in progress. Join the next game.” Reconnection is still open.
4. Rounds advance automatically so the host can play. Players who go swimming watch the same reveals from their devices. Everyone sees the winner. **Play again** reopens the same lobby with a fresh game, including one practice round. No points or persistent leaderboard.

## Round rules

Use the cutoff ranges and exception rules below. Recalculate at the start of each round. All available islands return on fresh ice, so no one has to remember which sank last time.

| Penguins still in | Available icebergs | What happens |
| --- | --- | --- |
| 9–100 | 1, 2, 3, 4 | Four secret choices |
| 4–8 | 1, 2, 3 | Three choices keep the small group competing for space |
| 3 | 1, 2 | A 2–1 split gives the lone penguin an immediate win |
| 2 | One finalist per iceberg | **The Last Fish** decides the winner automatically |
| 1 | Winner | Stop immediately, even if the game skipped the duel |

With three players choosing independently at random, two icebergs give a 2–1 split in six of eight possible arrangements. With three icebergs, all three could pick different ones. At two players there is no meaningful way to outguess the crowd. For a two-person start, practice uses two choices, then live play goes straight to the duel.

**How long to reserve.** A simple simulation of 10,000 games per group size gave median play times of 1 min 24 sec for 12 players, 2 min 32 sec for 50 and 3 min 14 sec for 100. This includes one practice round and any duel. It assumes independent uniform choices, no missed picks and no host pauses. Allow extra time for joining and explaining the rules. These estimates describe the proposed rules only, with no network or app performance measured.

**Pick · 15 seconds.** Tap or press a number to choose. A check means the server saved it. Last accepted pick before zero counts. Only you see your selection. The stage, other players and spectators see the clock and survivor list. No early reveal, crowd hints or response indicators, even if everyone answers immediately.

**Reveal · 3 seconds.** Lock simultaneously. Show every active iceberg’s count including zeros and a crowd of penguins. Highlight the losing iceberg with “#3 sinks! 12 penguins” or explain a special outcome. The display never maps people to individual choices during voting.

**Splash · 3 seconds.** Remove the losing iceberg, show the change in survivors and a personal “You're safe!” or “You went swimming. Watch the rest here.” Update the remaining names. Restore the next board, show the winner or start the duel.

| Example | Decision |
| --- | --- |
| 9, 6, 12, 4 | #3 sinks. 31 become 19. |
| 3, 3, 2 | “Thin ice!” The server picks uniformly between #1 and #2. Only that one sinks. Five remain. |
| 4, 0, 0 | “One tiny piece of ice survived!” The crowded floe sinks. One uniformly chosen penguin clings to a fragment and wins. No wipeout or repeated votes. |
| 2, 1 | Two swim. The single survivor wins immediately. |
| 2, 1, 1 | Two remain. Go straight to The Last Fish. |

**The Last Fish · 5 seconds.** Show the two finalists by name, one on each of two icebergs. “One fish. Two hungry penguins.” After a beat, one penguin disappears into the water. “Sam chased the fish. Jo wins!” The server picks the swimmer once with even odds. No tap, speed test or host discretion. Use text and the existing penguin sprites. A reload must show the same result. This is the only standalone tiebreaker.

## When something goes wrong

- **Phone drops offline.** Show reconnect status and Retry. Reopen the same link in the same browser with its saved session. Return to the same seat, remaining clock, last saved pick or result. Disconnecting after a saved pick leaves it in force. No extra time. A name alone cannot reclaim a seat on a new device.
- **No saved pick.** First miss gets a uniform random valid island at zero. Tell that player “We picked #2 for you.” A submitted pick resets the streak. On a second consecutive live miss move that player to watching before counting. Keep the board fixed for this reveal. If this leaves one, they win. If two remain, run the duel. If nobody would remain, void the round and hold for the host to resume with the previous survivors and cleared miss streaks.
- **The whole room misses.** If zero picks arrive, hold immediately without a draw, eliminations or new misses. Check connectivity and repeat the same turn. Practice can always complete without a response.
- **Host safety.** Queue **Pause after round** without interrupting a vote or exposing picks. **Resume** starts the next full timer. A lost stage connection automatically requests this hold at the next safe boundary. A completed outcome stands. Restore the stage from its saved host session. **End game** requires confirmation, returns everyone to the lobby and awards no winner. Host controls never include choosing a loser, viewing votes or reversing results.

## Acceptance contract

All rows are required for the approved first version. The Source column records where each requirement originated.

| ID | Purpose and observable acceptance | Source |
| --- | --- | --- |
| PP-01 | Recognizable, quiet winter scene. Use generated PixelLab art, readable numbers and the same board across devices. Verify every sink variant with audio off. | User |
| PP-02 | Let the organizer play fairly. One stage plus 2–100 seats via /holiday. The host phone counts once, the stage never counts. Reject player 101 and keep ordinary rooms at 12. | User + proposed minimum |
| PP-03 | Teach safely. One full 15-second practice before live play, no losses, then host starts with the connected roster. | User |
| PP-04 | Preserve suspense. Only the owner sees their confirmed pick before 15 seconds. Reveal totals together and sink exactly one busiest floe on an ordinary round. | User |
| PP-05 | Finish with a single winner. Test every threshold, tied maximum, unanimous vote, direct win and two-person random ending. | User + proposed exception rules |
| PP-06 | Keep everyone oriented. Show survivors on Zoom, give each player their status, prevent eliminated players from voting and allow a rematch. | User + proposed replay |
| PP-07 | Recover without duplicate seats. Resume before and after lock, handle missed turns and preserve saved decisions during disconnects. | User + proposed miss policy |
| PP-08 | Let the organizer manage interruptions. Verify stage loss, pause, resume, confirmed end and denial of host commands from players. | User + proposed controls |

## Package record

Version **0.1.0**, 2026-12-14. The owner approved the product rules, technical plan, visual studies and PixelLab source artwork in this package, then authorized implementation of PP-01 through PP-08. “Looks good. Let's build it. We need this ready for the party in a couple hours. Make sure you test it with 100 simulated players and the separate host screen.”

The owner specified paid PixelLab generation for art. No custom-drawn art, sound, chat, extra hazards, cosmetics, accounts, spectator-only admissions or changes to normal game limits are in scope. The initial target is the private Zoom party.

Implementation scope was frozen against Arcade base `c40fc014092a853fe7105e6fe8008db157c1cf93` in the HIGH lane. See [runtime and local acceptance evidence](TECHNICAL_PLAN.md#local-acceptance-evidence).
