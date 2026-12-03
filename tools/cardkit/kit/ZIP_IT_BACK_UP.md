# Zip it back up

When the art is done, or whenever you want to hand over what you have so far, make **one zip** and give it to
Claude. Pick whichever way suits you.

## A. Ask ChatGPT

If the images are in ChatGPT's copy of the kit (it saved them there, or you uploaded them to it), say:

> Run `python3 cardkit.py pack` and give me the download link for aces-card-art-return.zip.

If the images are on your computer instead, upload them to ChatGPT first (a few at a time is fine) and say:

> File these into parts/ with `python3 cardkit.py add`, then run `python3 cardkit.py pack` and give me the link.

## B. On your computer, with Python

Open a terminal in the `aces-card-art` folder and run:

```
pip install pillow          (once, if it isn't installed)
python3 cardkit.py pack     (on Windows: py cardkit.py pack)
```

It checks the file names, lays out the whole deck (have a look at `previews/contact_sheet.jpg`), and writes
**`aces-card-art-return.zip`** into the same folder. Big images are shrunk so the zip stays small; add
`--lossless` to keep them exactly as they are.

## C. No Python: zip the folder yourself

1. Check that `parts/` holds your images, named exactly as in `PROMPTS.md`: `pip_blades.png`,
   `court_tides_q.png`, `joker_big.png`, `back.png` and so on. (`.png`, `.jpg` and `.webp` all work and capitals
   don't matter, but a misspelt name is skipped.)
2. Zip the whole `aces-card-art` folder:
   - **Windows 11:** right-click the folder, then *Compress to ZIP file*. (Windows 10: *Send to*, then
     *Compressed (zipped) folder*.)
   - **Mac:** right-click (or Control-click) the folder, then *Compress "aces-card-art"*.
   - **Linux:** `zip -r aces-card-art-return.zip aces-card-art`

This zip holds the full-size images, so it can be large (50 MB or more). If it is too big to upload, use A or B,
which shrink it.

## Give it to Claude

Attach the zip in your conversation with Claude and say:

> Import the card art from this zip into Aces of the Hollow.

If you can't attach it, put it in the game's GitHub repository (*Add file*, then *Upload files*, into a folder
named `incoming`) and tell Claude it is there.

**Partial is fine.** Parts that are missing keep their placeholders, and the rest can follow later the same way.
Claude rebuilds every card from `parts/` with this same `cardkit.py` and `layout.json`, so the deck in
`previews/contact_sheet.jpg` is the deck the game gets.
