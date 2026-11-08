# Renamer

![Renamer: turn agent titles into useful tab names](preview.png)

An invisible **Herdr desktop-app mod** that names local tabs from titles
their agents already publish. Claude Code and Pi are the priority; OMP,
Codex and OpenCode use the same title-only path.

> **No layout included.** This package provides the invisible Renamer mod
> only. Add it to your own Herdr layout using the floating block below;
> copying the mod alone does not activate it. The screenshot layout is not
> included.

There is no control pane, window, tab-bar replacement, background daemon or
dependency installation. Installation does not create, clone, edit or switch
layouts.

## Use in your own layout

The Git distribution contains a self-contained `mods/Renamer/`: `main.js`,
`mod.json`, `controller.js` and `names.js`. Copy that folder into your Herdr
home's `mods/` directory (default: `~/.config/herdr-app/mods/`). Leave the
root recipe, preview, tests and tooling outside the app home. Generated
`*.d.ts` and `jsconfig.json` from local checks are not runtime files.

Do not overwrite a taken name or symlink. The optional Python 3 installer
refuses collisions and installs only those four files:

```sh
python3 scripts/install.py
# Alternate home or occupied name:
python3 scripts/install.py --home /path/to/herdr-home --name RenamerLocal
herdr-app check /path/to/herdr-home/mods/RenamerLocal
```

It honors `HERDR_APP_HOME`, records hashes in `.renamer-install.json`, and
never changes layouts, settings, keys, running processes or the displayed
window. Renamed folders need no internal path rewrite; use the chosen name
in the layout block below. Do not change the shared ownership key.

### Activate with a root-level floating block

Edit **your own** `layouts/<your-layout>.json` under your Herdr home
(`HERDR_APP_HOME`, default `~/.config/herdr-app`). If you use a shipped
layout, duplicate it in Herdr first; do not edit the shipped file.

This is a **root-level JSON fragment, not a complete layout**. Merge it
into your existing root object; do not replace your layout with it:

```json
{
  "floating": [
    {
      "id": "renamer",
      "content": { "mod": "Renamer" },
      "edge": "bottom",
      "align": "end"
    }
  ]
}
```

- If the root already has a `floating` array, append only the inner block
  to that array. Preserve its existing entries and all other root fields,
  including `children`; do not add a second `floating` property.
- If Renamer is already present in this layout, reuse that block instead
  of adding another instance. Keep just one copy per window's layout.
- If another node uses the id `renamer`, choose a unique id for this block.
  If you installed under another folder name, change `content.mod` to that
  exact name (for example, `RenamerLocal`).
- Copying the runtime folder alone does not activate it: the layout with
  this block must be the one you use. No layout is supplied by this package.

The containing root/node must be visible at startup. Do **not** use
`hidden: true` to make this float invisible: hidden slots do not start a
mod. Renamer instead renders an empty **0 × 0 element**. Herdr's float
renderer gives empty content no frame, background or shadow.

One copy runs per window showing a layout with that block. It follows live
agent/title changes across tabs without a polling loop. It stops if that
layout is no longer loaded or the window closes. It is not a headless
service independent of Herdr.

Do not launch it with `mod.open` or open it as a pane. An accidental
`mod.open` closes itself without starting the renamer. No key binding,
settings edit, agent integration change or app/core restart is required.

**This repository and its checks never add the float to a live layout.**

## Names

- **Claude Code:** remove leading activity glyphs.
- **Pi:** handle stock `π - Session Name - folder` titles and
  `pi-autoname`'s `π - [spinner -] Session Name`.
- **OMP:** remove its brand, state separator, spinner, private-use icon and
  generated category code.
- **Codex / OpenCode:** use useful native titles, stripping a matching
  agent-name prefix when present. No title means no invented topic.
- Title Case lower-case words, preserving `iOS`, `OAuth`, `GitHub` and
  `API`. Labels are capped at 80 Unicode code points.
- Ignore empty, folder-only, program-only and status-only titles.
- In a split tab, use its first supported agent pane, then stay with the
  owned terminal while it exists. Focus/status changes do not pick a sibling.
- Use exact pane/terminal addresses, not cwd, session recency or background
  agents without panes.
- Manage **local spaces only**; remote renames would send data off-machine
  and require separate approval.

There are no model calls, subprocesses, network requests, transcript reads
or first-prompt discovery. Any title generation by a harness or an already
installed extension is that harness's existing behavior, not a new call
from this mod.

## Manual names and multiple copies

An unnamed tab is eligible automatically. **All existing named tabs are
manual unless Renamer previously set their current name**, even names like
`Pi` and `Claude Code`.

- Rename a managed tab yourself (for example, with F2) to stop future updates.
- Clear a tab's name to opt it back into automatic naming.
- A manual name identical to the current automatic name is not observable;
  use a different name if you want to stop updates.

Renamer persists the last applied name, exact terminal address and pending
request in `shared("renamer.titles.v1")`. It waits for live confirmation
before treating a request as applied, prunes closed tabs, and rechecks the
current name before sending a command.

Copies sharing ownership do not resend pending requests. Independent
windows can queue the same target; applying that same name is idempotent.
A later observed manual name releases ownership in both. There are no
automatic retries of uncertain queued requests. For a stuck pending request,
set a different manual name, allow it to be observed, then clear the name.

**API limit:** `tab.rename` has no acknowledgment or atomic expected-name
check. An already-queued command can still race a later manual rename.
Identical manual/automatic names and pending targets are indistinguishable.
An absolute never-overwrite guarantee requires API support in Herdr.

## Validate

Development checks require Node 20+, Python 3 (installer tests), and the
installed `herdr-app`; no npm dependencies:

```sh
npm test
herdr-app check mods/Renamer
```

`npm run check` runs the same native check. Naming/ownership tests cover
all title formats, exact terminal association, split panes, late titles,
manual names, queued/failed commands and two-copy convergence.

`herdr-app check mods/Renamer --print-spec` shows the empty 0 × 0 root.
This proves the native initial view loads, not long-running live behavior.

Verified for this distribution on `herdr-app 0.1.13` / native shell 0.7.1:
52 tests, the empty native initial render, and a native screenshot fixture.
The fixture feeds synthetic titles through the real controller and displays
its output with Herdr's shipped tab renderer; it never renames real tabs.
It is not evidence of long-running live ownership behavior.

The earlier window-based prototype named live Claude/Pi tabs successfully,
but that UI has been removed. Fresh live activation/interaction testing of
the invisible float is a separate user-owned step. No layout switch,
restart or mouse/key automation is part of package validation.

## Sources read, not executed

New implementation informed by:

- [longwave/herdr-auto-tabs](https://github.com/longwave/herdr-auto-tabs/tree/4be0878452829468dc701015bf53f82559f72ed4):
  native titles, `tab.rename`, persisted last-name ownership.
- [alanszhang/herdr-omp-auto-tabs](https://github.com/alanszhang/herdr-omp-auto-tabs/tree/4393d50ed876eac04a5e87c398c78284b6708b53):
  OMP title wrappers.
- [benjaminsicard/herdr-mods/universal-auto-tabs](https://github.com/benjaminsicard/herdr-mods/tree/7ec0b348e08da4e814514623574145cb67fd33cb/universal-auto-tabs):
  pending-command confirmation and the documented API race.
- Read-only local `herdr-plugin-renamer`: Title Case labels; its model-call
  chain and git/workspace renaming are intentionally not ported.
- Read-only local `herdr-codewalker`: desktop mod structure.
- Installed Herdr guide/API types, stock Pi and `pi-autoname` title
  formatters, and Herdr's empty-float renderer.

No downloaded mod or legacy plugin was run, built, edited or installed.

## Update and remove

For an installation made with `scripts/install.py`, obtain the reviewed new
source and run the same command with the same home/name. The installer checks
all four installed file hashes before changing any runtime file. It refuses
locally edited files, unknown folders and symlink targets; it does not adopt
an older manual copy. Extra files are left alone. It is not a concurrent
installer or a multi-file transaction; back up before an update.

For a manual copy (including an existing installation without the ownership
marker), back up that **specific mod folder**, compare all four files with
the reviewed source, and resolve local changes yourself. Either replace
only those reviewed files, or install to a new unused name and change only
your own layout's `content.mod` when ready. Do not overwrite a different mod
or delete the entire `mods/` directory. Run the native check after updating.

To stop it, remove only its floating block from your personal layout. Then
remove only the runtime folder you installed. Existing tab names stay as
they are; Renamer does not undo names. Uninstall does not erase Herdr's
shared ownership record. Do not delete `shared.json` (it belongs to all mods).

## Dependencies and access

| Scope | Requirements / access |
| --- | --- |
| Runtime | Herdr desktop with the installed guide's live-data, shared-state, timer and `tab.rename` APIs; checked on 0.1.13. No Node, Python, npm packages, CLI helpers, keys or API tokens required. |
| Title source | A supported harness already publishing meaningful native terminal titles. Missing titles are not generated. |
| Reads | Herdr-provided spaces/tabs, panes, terminal metadata and `renamer.titles.v1` shared state. No terminal contents, transcript files or prompts. |
| Writes | Local `tab.rename` commands and that one shared state key. Herdr persists names/state. No direct filesystem writes or network requests. |
| Never does | Runs programs, starts/kills agents or terminals, changes layouts/settings/keys, contacts models or renames remote tabs. |
| Installer/tests | Python 3 for the optional installer; Node 20+ and `herdr-app` for checks. Installer writes only the selected runtime folder and ownership marker. |
| Preview tooling only | Python 3 + Pillow (`python3 -m pip install Pillow` in a development venv), local SF Pro fonts or explicit font paths. Not needed by users of the mod. |

Herdr mods are trusted code, not sandboxed extensions. These are this
implementation's limits, not restrictions enforced by the app. Review
source before installing any revision.

## Preview source and reproduction

See [`preview/README.md`](preview/README.md). The published source screenshot
is [`preview/native-tabs.png`](preview/native-tabs.png); composition is
[`preview/compose.py`](preview/compose.py). It shows real native tab widgets
with synthetic data, not drawn UI or the obsolete control panel. Rebuild:

```sh
python3 preview/compose.py
```

## Distribution

Source and updates: <https://github.com/kaishin/herdr-renamer-mod>.
Licensed under the [MIT license](LICENSE).

The package lives at repository root: `RECIPE.md`, `preview.png` and
`mods/Renamer/`, with no `layouts/` or `keys.json` distribution.
The public repository uses the `herdr-mod` topic for gallery discovery at
<https://herdr.dev/mods/>. Herdr documents indexing within the hour;
a topic does not guarantee immediate listing.
