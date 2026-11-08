# Renamer preview

`../preview.png` is a 2560 × 1280 gallery composition (rendered at 2×). `native-tabs.png` is
its genuine native screenshot source, cropped to exclude the surrounding
live window. No private data is in this file. `compose.py` adds marketing
text and subtle drop shadows and crops/resizes the screenshot with rounded
clipping; it does not draw tab UI.

Renamer is invisible. Its most visible effect is named tabs, so the image
shows the installed Herdr **stock tab renderer**, not a nonexistent Renamer
panel. Before/after annotations belong to the marketing composition.

## Synthetic native fixture

Captured on Herdr 0.1.13 / GPUI shell 0.7.1. The stock tabs `main.js` SHA-256
was `12d4ecc89dbf864d5a889f240adaea25590812e0be1835bbdb3e636fe14f51d3`.
`prepare-native.py` refuses another revision until its source is reviewed.
It reads the installed renderer, substitutes an in-memory environment,
disables panel persistence and makes every command/overlay action a no-op.
The existing renderer still builds the actual native tab elements.

Two synthetic unnamed tabs initially show Claude Code and Pi. Their titles
are `✳ fix OAuth login` and `π - review API client - app`; exact demo
terminal associations and `/demo/app` are fabricated. The real Renamer
controller computes `Fix OAuth Login` and `Review API Client` with a rename
callback that changes **only this in-memory fixture**. No live names,
shared state, layout, keys, settings or agents are read or written by it.
The demo's dark palette is fixed for a repeatable capture.

## Recompose without the running app

Requires Python 3, Pillow and the local SF Pro Display Regular/Bold fonts:

```sh
python3 preview/compose.py
# The default writes ../preview.png at 2560 × 1280, with high-resolution marketing text.
# Native screenshot crops use the existing source resolution.
# Optional smaller export:
python3 preview/compose.py --scale 1 --output /tmp/renamer-preview-small.png
# Other fonts are supported; line metrics may differ:
python3 preview/compose.py --font /path/to/regular.ttf --bold-font /path/to/bold.ttf
```

Fonts are used for the marketing text only and are not redistributed.

## Recapture only with an authorized display slot

Do not open an overlay while another agent/person owns the shared display.
No app/core restart or pointer/key automation is needed.

1. Obtain permission/a capture slot and record `herdr-app status`.
2. Choose an **unused** temporary mod name. Preparation refuses an existing
   output directory:
   ```sh
   python3 preview/prepare-native.py "$HOME/.config/herdr-app/mods/RenamerDistributionPreview"
   herdr-app check "$HOME/.config/herdr-app/mods/RenamerDistributionPreview"
   herdr-app do mod.open --name RenamerDistributionPreview
   herdr-app shot /tmp/renamer-native-window.png
   herdr-app do mod.open --name RenamerDistributionPreview
   ```
   The second `mod.open` toggles **that mod only** closed. Verify overlays
   and errors with `herdr-app status`, then release the slot. Honor a custom
   `HERDR_APP_HOME` in the paths above.
3. Inspect the capture. Crop **only the inside of the fixture** before
   adding it to the repository. In this 3840 × 2098 capture the source box
   was `(1302, 832, 2538, 1266)`, giving 1236 × 434 pixels. Coordinates
   depend on window size/zoom; never reuse blindly. The full window capture
   is deliberately not distributed because its surroundings may be private.
4. Save the sanitized crop as `preview/native-tabs.png`. Adjust the two
   crop boxes in `compose.py` if the source dimensions changed; inspect the
   final image. The current boxes select native tab bars only.
5. Remove **only your temporary fixture folder**, not any real mod. The
   distribution's `mods/Renamer/` is unaffected. Never ship the fixture as
   runtime; it is inert demo data, not a working Renamer instance.

This capture verifies native rendering of computed example names, not
long-running behavior against real tabs or manual rename races.
