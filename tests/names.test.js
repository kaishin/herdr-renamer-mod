import test from "node:test";
import assert from "node:assert/strict";
import { nativeName, agentSources, sourceFor, tabRows } from "../mods/Renamer/names.js";

const program = { key: "pi", name: "Pi", agent: true, shell: false };
const pane = { pane: "p1", terminal: "t1", tab: "tab1", app: "pi", cwd: "/work/my-app", program };

const titles = [
  ["Claude spinner", "claude", "✳ fix OAuth login", "Fix OAuth Login"],
  ["Claude braille", "claude", "⠋ Review iOS API", "Review iOS API"],
  ["separated spinner frames", "claude", "· ⠋ Fix API", "Fix API"],
  ["Claude punctuation", "claude", "#123: fix login", "#123: Fix Login"],
  ["stock Pi", "pi", "π - fix iOS login - my-app", "Fix iOS Login"],
  ["stock Pi unnamed", "pi", "π - my-app", null],
  ["Pi autoname working", "pi", "π - ⠦ - Plan Herdr desktop agent tab", "Plan Herdr Desktop Agent Tab"],
  ["Pi autoname idle", "pi", "π - fix API client", "Fix API Client"],
  ["Pi title keeps category-like prose", "pi", "π - API: fix login", "API: Fix Login"],
  ["Pi no wrapper", "pi", "review GitHub PR", "Review GitHub PR"],
  ["OMP idle", "omp", "π > \uE0A0 FEAT: fix login", "Fix Login"],
  ["OMP moon spinner", "omp", "π 🌒 \u{F0001} FIX: resolve timeout", "Resolve Timeout"],
  ["OMP line spinner", "omp", "π | review parser", "Review Parser"],
  ["OMP disabled state", "omp", "π: CODE: update parser", "Update Parser"],
  ["OMP reporting as Pi", "pi", "π ! \uE0A0 FIX: repair build", "Repair Build"],
  ["Codex native title", "codex", "Codex - fix SQL migration", "Fix SQL Migration"],
  ["OpenCode native title", "opencode", "opencode: update API client", "Update API Client"],
  ["Unicode task", "claude", "✳ 日本語のログイン修正", "日本語のログイン修正"],
  ["folder placeholder", "claude", "my-app", null],
  ["full path placeholder", "pi", "/work/my-app", null],
  ["home path placeholder", "claude", "~/work/my-app", null],
  ["agent placeholder", "claude", "Claude Code", null],
  ["status placeholder", "pi", "π - Thinking…", null],
  ["empty spinner", "pi", "π - ⠋", null],
  ["terminal address", "claude", "t1", null],
  ["control cleanup", "claude", "\x1b[31mfix\x1b[0m\nAPI\x00", "Fix API"],
];
for (const [name, harness, title, expected] of titles) {
  test(name, () => {
    assert.equal(nativeName({ ...pane, harness, title }), expected);
  });
}

test("long Unicode titles are bounded without cutting a surrogate pair", () => {
  const name = nativeName({ ...pane, harness: "claude", title: "修".repeat(100) });
  assert.equal(name, "修".repeat(79) + "…");
});

test("session association uses exact terminal addresses, not cwd or unqualified remote ids", () => {
  const sources = agentSources([
    { ...pane, terminal: "macbook/t1", app: null, program: null },
    { ...pane, terminal: "t1", app: null, program: null },
    { ...pane, terminal: null, mod: "Pi", title: "Not an agent" },
  ], [
    { address: "t1", report: { app: "claude-code" }, title: "Fix local login" },
    { address: "macbook/t1", report: { app: "pi" }, title: "π - Fix remote parser" },
    { address: "t2", parent: "t1", report: { app: "pi" }, title: "Background child" },
  ], "tab1");
  assert.deepEqual(sources.map(s => [s.terminal, s.harness, nativeName(s)]), [
    ["macbook/t1", "pi", "Fix Remote Parser"],
    ["t1", "claude", "Fix Local Login"],
  ]);
});

test("a pane moved to another tab and a finished terminal are not session sources", () => {
  assert.deepEqual(agentSources([
    { ...pane, tab: "other" },
    { ...pane, terminal: "t2" },
  ], [{ address: "t2", state: "finished", title: "Old title" }], "tab1"), []);
});

test("a live shell cannot inherit stale terminal agent metadata", () => {
  assert.deepEqual(agentSources([{ ...pane, app: "fish" }], [
    { address: "t1", report: { app: "pi" }, title: "Old task" },
  ], "tab1"), []);
});

test("a shell ignores previous titles even if an agent report is stale", () => {
  assert.deepEqual(agentSources([{ ...pane, program: { key: "shell", shell: true } }], [
    { address: "t1", report: { app: "pi" }, title: "Old task" },
  ], "tab1"), []);
});

test("known agent programs work before the first status report", () => {
  const sources = agentSources([{ ...pane, app: null }], [], "tab1");
  assert.equal(sources[0].harness, "pi");
});

test("split-tab selection stays with its owned terminal, then falls back in pane order", () => {
  const first = { ...pane, focused: true };
  const second = { ...pane, terminal: "t2", focused: false };
  assert.equal(sourceFor([first, second], "t2").terminal, "t2");
  assert.equal(sourceFor([first], "t2").terminal, "t1");
  assert.equal(sourceFor([], "t2"), null);
});

test("remote spaces never become rename candidates without approval", () => {
  const rows = tabRows({
    spaces: [{ name: "Remote", machine: "macbook", tabs: [{ id: "tab1", name: "1", named: false }] }],
    panes: [{ ...pane, title: "π - Fix API" }], terminals: [],
  }, {});
  assert.deepEqual(rows, []);
});
