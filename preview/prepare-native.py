#!/usr/bin/env python3
"""Prepare a temporary native tab-bar demo; does not open it or change real tabs."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path, help="new temporary mod directory (must not exist)")
args = parser.parse_args()
home = Path(os.environ.get("HERDR_APP_HOME", "~/.config/herdr-app")).expanduser()
stock = (home / "mods/tabs/main.js").read_text()
expected = "12d4ecc89dbf864d5a889f240adaea25590812e0be1835bbdb3e636fe14f51d3"
if hashlib.sha256(stock.encode()).hexdigest() != expected:
    raise SystemExit("Installed tabs renderer changed; review imports and side effects before updating this fixture")
args.output.mkdir(parents=True, exist_ok=False)
# Keep the real shipped native renderer. Replace only its environment and data.
stock = stock.replace('import { spaces, panes, run, openOverlay, theme, window, shared, layout, settings } from "herdr";',
'''import { spaces, panes, run, openOverlay, theme, window, shared, layout, settings } from "./environment.js";''')
(args.output / "stock-tabs.js").write_text(stock)
for file in ("names.js", "controller.js"):
    shutil.copyfile(ROOT / "mods/Renamer" / file, args.output / file)
(args.output / "environment.js").write_text('''
import { syncNames } from "./controller.js";
const snapshot = {
  spaces: [{ id: "demo", name: "Demo", active: true, machine: null, tabs: [
    { id: "demo-claude", name: "Claude Code", named: false, active: true, status: "idle" },
    { id: "demo-pi", name: "Pi", named: false, active: false, status: "done" },
  ] }],
  panes: [
    { pane: "demo-p1", terminal: "demo-t1", tab: "demo-claude", app: "claude-code", title: "✳ fix OAuth login", cwd: "/demo/app" },
    { pane: "demo-p2", terminal: "demo-t2", tab: "demo-pi", app: "pi", title: "π - review API client - app", cwd: "/demo/app" },
  ], terminals: [],
};
const before = JSON.parse(JSON.stringify(snapshot.spaces));
let owners = {};
syncNames({ read: () => snapshot, saved: () => owners, save: v => { owners = v; }, rename: (id, name) => {
  const tab = snapshot.spaces[0].tabs.find(tab => tab.id === id); tab.name = name; tab.named = true;
}});
let mode = "before";
export const select = value => { mode = value; };
export const spaces = () => mode === "before" ? before : snapshot.spaces;
export const panes = () => [];
export const run = () => null;
export const openOverlay = () => null;
export const layout = () => null;
export const shared = () => [];
export const settings = () => ({ zoom: 1 });
export const window = () => ({ buttons: false });
export const theme = () => ({ chrome: "#191d23", raised: "#292f38", foreground: "#f3f4f5", muted: "#b7bec8", dim: "#808997", hover: "#303741", border: "#414954", done: "#9bc9b0" });
''')
# syncPanel is disabled: no panel-restoration writes, even to mod localStorage.
(args.output / "main.js").write_text('''
import { View, div } from "gpui-kit";
import Tabs from "./stock-tabs.js";
import { select } from "./environment.js";
export default class Preview extends View {
  init() {
    this.tabs = new Tabs(); this.tabs.pressed = null;
    this.tabs.syncPanel = () => {};
  }
  render() {
    select("before"); const before = this.tabs.render();
    select("after"); const after = this.tabs.render();
    return div().w(620).h(220).flex().flex_col().bg("#191d23")
      .child(div().w(620).h(54).flex_none().child(before))
      .child(div().w(620).h(112).flex_none())
      .child(div().w(620).h(54).flex_none().child(after));
  }
}
''')
(args.output / "mod.json").write_text(json.dumps({"place": "none", "overlay": {"width": 620, "height": 220}}) + "\n")
print(args.output)
