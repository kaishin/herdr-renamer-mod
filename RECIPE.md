# Renamer

Local Herdr tabs get readable names from titles their agents already publish. Renamer itself is invisible: it adds no pane, control panel or tab-bar replacement. The preview shows the effect in Herdr's native tab bar with synthetic titles, not a Renamer settings screen.

![Renamer](preview.png)

## What you see

Only the names in the person's existing tab UI change. Leave its sizes, colors, typography, icons and status indicators alone. The mod renders an empty 0 × 0 native element with no frame, background or shadow. The existing layout determines how tab names appear.

The 2560 × 1280 distribution preview uses a left-to-right linear gradient from green (`#194b36`) to pure black, sage accent, the name and benefit on the left, and genuine native tab-bar screenshot crops on the right. Its before/after labels are marketing annotations. No terminal transcript or private data appears in the published image.

## How it behaves

- Follow useful native titles from Claude Code, Pi, OMP, Codex and OpenCode in **local spaces only**. Remove supported brands, activity glyphs and Pi folder suffixes; Title Case lower-case words while preserving mixed-case names/acronyms. Cap labels at 80 Unicode code points. Ignore empty, folder-only, program-only and status-only titles.
- Working, blocked, done and idle do not change Renamer's appearance: it has none. Existing tab UI retains its own status rendering. Activity changes must not choose a different pane in a split.
- Use the first supported agent pane in tab order, then stay with the owned terminal while it exists. Associate sources by exact terminal address, never matching folders or background agents without panes.
- All initially named tabs are manual unless the persisted ownership record matches. Adopt unnamed tabs. An observed manual rename releases ownership; clearing the name opts back in. A manual name equal to the automatic name cannot be detected.
- Wait for a queued name to appear before confirming ownership. Do not resend uncertain requests automatically. Prune closed tabs and recheck live data before each rename.
- No buttons, key bindings, hover actions, animations, polling, subprocesses or model calls. An accidental overlay launch closes itself without starting naming. One copy runs per window that shows a layout containing the mod, and stops when that layout copy closes.

## Built from

Ship these four self-contained runtime files in `mods/Renamer/`:

- `main.js`: `View`/`div` from `gpui-kit`; `spaces`, `panes`, `terminals`, `shared`, `setShared`, `run`, `props`, `closeOverlay` from `herdr`. Subscribe through native live-data reads. Compare relevant rows, names and ownership; coalesce reconciliation with `cx.timer.after(0, …)`. Never retain `cx`. Return `div().id("renamer").w(0).h(0)`.
- `names.js`: pure cleanup, exact source association, stable split selection and owner-record validation.
- `controller.js`: reconcile through injected read/save/rename functions. Persist last applied name, terminal and pending origin in shared key `renamer.titles.v1`; send `tab.rename { id, name }` only for eligible tabs.
- `mod.json`: `{ "place": "none" }`, no overlay configuration.

No shipped mod is a runtime dependency. The user's existing tab renderer displays the resulting names. No `layouts/`, `keys.json`, theme, fonts, external assets or helper processes are required. No filesystem or network calls are made by runtime code; Herdr persists shared state itself.

For placement, instruct the person to append this block to their **own always-visible layout root's `floating` array**, keeping all existing entries. Do not make this edit for them as part of a distribution install:

```json
{
  "id": "renamer",
  "content": { "mod": "Renamer" },
  "edge": "bottom",
  "align": "end"
}
```

If the folder is renamed, update `content.mod` accordingly. Keep the shared ownership key the same so copies coordinate. Use a unique layout node id if `renamer` is taken.

## Watch out

- Hidden nodes do not start mods. Use the empty render, not `hidden: true`. Do not use `mod.open` to activate Renamer.
- Never overwrite a taken mod name, including shipped mods or symlinks. Installation must preserve layouts, settings, keys and unrelated files. No app/core restart is needed.
- Herdr's queued rename API has no acknowledgment or atomic expected-name check. An already-queued rename can race a later manual edit. Do not promise absolute protection or infer success from sending a command.
- A pending request can stay uncertain; recovery is to set a different manual name, let it be observed, then clear it. Separate windows can idempotently queue the same name.
- A harness must already publish a useful title. This mod cannot invent one from prompts, transcripts or cwd. Remote naming needs separate approval and is not implemented.
- Native initial-render checks are not long-running interaction tests. The preview fixture uses synthetic in-memory data and does not rename live tabs. Do not recreate the removed control-panel prototype shown in older development screenshots.

## Done when

1. `npm test` passes naming, ownership and installer safety tests (Node 20+ and Python 3; no npm dependencies).
2. `herdr-app check mods/Renamer --print-spec` passes and prints an empty 0 × 0 root. Check every installed copy too; inspect `herdr-app status` for errors.
3. A clean temporary home can receive just the four runtime files. Repeating the owned install preserves unrelated files; unknown folders, symlinks and local runtime edits are refused.
4. `python3 preview/compose.py` reproduces the root `preview.png` from `preview/native-tabs.png` (Pillow and the documented fonts required). The image is 2560 × 1280, and the visible native names are synthetic and readable.
5. If the user authorizes live activation, verify an unnamed local agent tab adopts and follows its title, a different manual name stops updates, and clearing it resumes. If activation would require editing their layout, stop and hand that step to them. Do not switch layouts, restart the app/core or automate mouse/keys to complete this check.
