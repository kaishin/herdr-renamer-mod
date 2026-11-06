# Renamer — mod only

Ship only `mods/Renamer/`. Never ship, create, clone, edit or switch a layout;
never touch the user's `layouts/`, `keys.json` or `settings.json`.

## Runtime

- `main.js`: a GPUI View subscribed to live Herdr spaces, panes, terminals
  and shared ownership. Reconcile meaningful changes with `cx.timer.after`;
  do not retain cx or poll. Return an empty `div().w(0).h(0)`, with no UI.
  Accidental overlay launches close immediately without starting naming.
- `mod.json`: only `{ "place": "none" }`. No overlay configuration.
- `names.js`: pure native-title cleanup for Claude Code, Pi, OMP, Codex and
  OpenCode; Title Case labels; exact terminal association; stable split-pane
  selection. Ignore placeholder titles and remote spaces.
- `controller.js`: persisted last-name ownership and pending confirmation.
  Adopt only unnamed or already-owned tabs. An observed manual name wins;
  clearing a tab's name opts it back in. Prune closed tabs, recheck before
  each command and never resend an uncertain pending request automatically.

No panel, tab-bar replacement, subprocess, transcript reader, model call,
network request or background daemon. Two copies sharing state do not resend
pending commands; independent windows can idempotently apply the same title.

Herdr's queued rename API has no compare-and-set. Already queued writes can
race manual changes; do not claim an absolute guarantee.

## User-owned placement

The README instructs the user to append this object to their own always-visible
layout root's `floating` array, preserving other entries:

```json
{
  "id": "renamer",
  "content": { "mod": "Renamer" },
  "edge": "bottom",
  "align": "end"
}
```

Do not mark the float/host hidden. Empty content, not a hidden slot, makes it
invisible and allows it to start. One copy runs per window showing that layout.

## Validate and stop

Run `npm test` and `herdr-app check mods/Renamer`. The native spec must show an
empty 0 × 0 root. If a live test needs the layout block, stop and report that
the user must add it. Do not activate the mod, switch layouts, restart Herdr/core,
move focus or automate mouse/keys to test it.
