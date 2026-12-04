# The trailer

A 60 s portrait launch trailer: 1080x1920, 30 fps, H.264 with AAC, mastered to -14 LUFS. The music is
"Oh No, Robot Insects" from VECTORCLAD.

Every gameplay shot is the game itself. Each clip is captured frame by frame under a fake clock, with real rules and real
foes. A clip's opening table and hands are staged, and the staged foes keep their own traits and skills. The game's own
damage floats stay in the page but are not painted: the compositor draws each blow's number itself, at the same moment,
over the same portrait, so a blow shows one number. Status words (Burning, Frozen) are left as the game draws them.
The compositor draws the trailer one frame at a time as a pure function of the frame number, locked to the song's beat
grid (120 BPM, beats at 0.04 + 0.5k s).

```bash
tools/trailer/make.sh /path/to/vectorclad            # -> dist/trailer/trailer.mp4 (about 15 min of captures, 10 of render)
```

To run one stage by hand, run its script from the work folder (`dist/trailer`). It needs the game on :8200 and the
compositor's site on :8300, both started by make.sh.

| stage | script | output |
|---|---|---|
| the deck in HD | `tools/cardkit/kit/cardkit.py export` | `hdcards/`: the cards at 840 px, the Slab's at 540 |
| a staged strike, checked against the rules first | `node tools/trailer/sim.mjs tools/trailer/specs.json [clip]` | the lines, hands, damage and statuses it will make |
| capture | `node tools/trailer/capture.cjs [clip ...]` | `cap/<clip>/0000.jpg...` at 1620x2880, plus `meta.json` |
| the lords | `node tools/trailer/lords.cjs` | `site/lords.json` |
| the beat grid, the 60 s edit | `beats.py`, `music_edit.py /path/to/vectorclad` | `audio/beats.json`, `audio/music_edit.wav` |
| the game's foley | `node tools/trailer/sfx.mjs` | `sfx/*.f32` |
| frames | `node tools/trailer/render.cjs frames 0 1800 4 1 1` | `frames/00000.png...` |
| sound | `cues.cjs cues.json`, then `audio_mix.py cues.json audio/mix.wav` | `audio/mix_ln.wav` |

`meta.json` holds four things:
- the taps, as frame and screen point
- for every frame: the banners, floats, lit cards, stone and hand counts, and status chips
- the layout of the stones, portraits, bars and hands

The compositor finds the game's events from these (`evs`, `nChange`, `hitsOf`) and times its words, slams and sound to them.

## Files
- `specs.json`: each clip's fight (calling, land, stop), its staged table and hands, and the moves to tap.
  - Change a table, then run `sim.mjs` on it before capturing.
  - Never stage a strike on a thorned (Barbed) foe: its barbs would hurt you, which the shot would have to show.
- `capture.cjs`, `caplib.cjs`: Playwright, with these pieces:
  - The page clock is paused and moved 1/30 s per frame.
  - Every CSS animation is paused, then seeked to its own time.
  - The game's cards are swapped for the HD export.
  - The hint line is hidden.
  - `stageDeal` gives a fight's own first deal the faces the spec names. It swaps them with their twins, so the deck stays whole.
- `compositor/trailer.js`: the edit.
  - `build()` lists the shots by time. Each shot is a clip with a time-warp (`RM`: trailer time to clip frame, keyed on the game's own events) and a camera (`camK`: zoom and focus).
  - It also holds the overlays (supers in one band at y 1370-1500, slammed cards, light runs, the damage number on the foe's portrait) and the sound cues.
  - The game sits at 92%, anchored to the top.
- `audio_mix.py`:
  - the music edit, with its two stop-downs and hard silences (15.62-16.00, 51.74-52.00)
  - ducks under the game's line ticks, but none under the drop (16.0-18.3)
  - the game's foley and a few made hits (boom, thump, slam, whoosh, riser, shimmer, drone)
  - a look-ahead limiter, then a two-pass loudnorm
- `sheet.py frames out.jpg [cols] [width]`: a contact sheet.
