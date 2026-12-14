# Penguin Panic · Look and feel

A tiny red-scarfed penguin stands on chunky blue ice. For 15 seconds the ocean is suspiciously empty. At zero, everyone appears at once. Give the crowd a moment to spot the disaster, then leave a clean patch of water where the busiest iceberg used to be.

**Zoom · reveal** — 24 players split 5 / 4 / 9 / 6. The names on the right are the pre-splash roster. The 15 survivors replace them after the splash.

![Zoom reveal with four icebergs and a roster of 24](visuals/stage.png)

**Phone · earlier in that round** — Sam has picked #3. Nobody else can see that choice yet.

![Phone with a private check mark on iceberg 3](visuals/phone.png)

These are static layout studies made with the actual generated sprites. [Product rules and approval record](PRODUCT.md) · [Build and verification plan](TECHNICAL_PLAN.md). The owner approved both studies and the three PixelLab sources as the visual reference for PP-01, PP-03, PP-04 and PP-06. They do not demonstrate runtime behavior.

## PixelLab generation

All three original PNGs below were generated using **PixelLab Pro Flash** on the owner's subscription on 2026-12-14. No hand-drawn source or input image was used. Keep the native files as masters. PixelLab saved them to the account gallery. The job results reported **19 generations** in total.

| Source | Output | Generation brief | PixelLab gallery ID | Units |
| --- | --- | --- | --- | --- |
| [Penguin](visuals/penguin.png) | 16×16 transparent | Round, front-facing baby penguin, cream face and belly, dark flippers, orange beak and feet, red scarf. Single clear pose. | `99e8e6f9-4532-57a3-a17d-59c119c3551a` | 5 |
| [Iceberg](visuals/floe.png) | 96×64 transparent | Broad flat snow cap with chipped corners, faceted cyan front and navy underside. Plenty of room to stand. | `fe49e4aa-d2f5-55df-b6e7-4a8b3aeab7fa` | 5 |
| [Water](visuals/sea.png) | 240×144 opaque | Overhead deep teal sea with short horizontal glints, no shore or horizon. Crop the pale perimeter outside the playfield. | `e8e27938-73fc-5978-95f8-45dd64462975` | 9 |

One penguin × one direction × one frame, one iceberg and one sea. No separate characters, fish illustration, frame animation, sounds or music. Scale with nearest-neighbor sampling. Anchor feet at bottom center and each iceberg at the center of its slot. Keep numbers, names and counts in live text. The board is a choice grid, so no collision map, moving camera or physics is necessary.

### Board pack

Five matching 912×516 PNG layouts composed from the same generated art. No labels or penguins baked in. Each link shows the precise water left after a sink.

[All four](visuals/all-four.png) · [#1 gone](visuals/without-1.png) · [#2 gone](visuals/without-2.png) · [#3 gone](visuals/without-3.png) · [#4 gone](visuals/without-4.png)

![The board after number three sinks](visuals/without-3.png)

Use the original layers for responsive screens and reduced boards. Hide #4 for three choices. Hide #3 and #4 for two, centering the top pair vertically and keeping 1 left and 2 right. During a reveal keep the remaining icebergs still. Change board size only between rounds. No regeneration required.

## What must read over Zoom

- **Spot the safe ice.** Fixed, slightly overhead view. Keep the chunky white platforms, luminous cyan undersides, dark blue water, cool diffuse light and contrasting warm scarves. Preserve the playful, slightly absurd holiday mood. Clear water between all targets. Keep 1 and 2 above 3 and 4, left to right.
- **Read the crowd.** During choice all ice is empty on the stage. During reveal show one penguin per pick up to ten per floe in two rows of five. For larger crowds show ten plus an explicit “+N more” and the exact total. Empty ice shows 0. Use a large penguin next to the winning name. A spectator must distinguish island numbers at the corner from totals along the bottom.
- **Know who's left.** Show the survivor total at all times. At 1280×720 the stage reserves a 100 px header, 912×516 board and a right rail about 280 px wide. Use 32 px outer margins and 24 px gap. Page the alphabetized roster every 5 seconds with a page indicator and previous/next controls. Up to 24 short names or 12 longer names per page. Allow long names to wrap and reduce rows if needed. Keep a stable order while picking. Show both finalists and the winner in full.
- **Make one tap count.** At 390×844 use full-width board, timer, status and large numbered buttons. At 320×568 keep the clock and all choices visible together, moving secondary help below. Desktop players use the same controls. Real buttons, at least 48×48 CSS px, visible focus, keyboard 1–4 or Tab and Enter. Omit inactive targets. “Saving…” precedes “✓ Iceberg 3 saved”. Connection loss shows “Reconnecting…” with Retry. Never imply a pick was saved without an acknowledgment.

Use system Arial or sans-serif bold for plain-language directions and names, monospace bold for labels and numbers. Stage title 38 px, totals 34 px, roster 20–22 px. Phone headings 23–27 px and body 18 px. Navy #081F32 background, #10314A panels, #F5FCFF text, #8AE6F1 labels, #FFDA6B focus and selected state, #B42638 with white text for sinking. Use words and check marks in addition to color. Announce phase changes, saved picks and personal outcomes to assistive technology, avoiding per-second announcements.

## Sequence and proof

Show the friendly practice label throughout the example. In live play replace the timer with the losing number at lock. Hold all totals for 3 seconds, swap to open water, hold the result for 3 seconds. No tween needed. In the duel show both names for 3 seconds and the fish joke with the swimmer gone for 2 seconds, then hold the winner screen. No flashing, audio cues or mandatory motion. Keep the clock, phase and action available without watching Zoom.

Before expanding beyond the first working round, compare the actual desktop and phone views next to both studies and the three source PNGs. Test selection, hidden votes, reveal, splash and spectating. Then inspect the 100-person roster, reconnect, two-iceberg round, duel and win. Watch a full cycle at normal speed on both devices. Allow responsive spacing, font substitution, cropped water and fewer roster rows. Wrong island order, illegible counts, buried penguins, blurred sprites, hidden controls or premature crowds fail the comparison. Record actual captures and playback separately from rule tests. The repository reviewer must open the approved references and current runtime evidence for visual review. See [the runtime comparison](TECHNICAL_PLAN.md#local-acceptance-evidence).
