import test from "node:test";
import assert from "node:assert/strict";
import { syncNames } from "../mods/Renamer/controller.js";

function fixture() {
  const snapshot = {
    spaces: [{ name: "Project", machine: null, tabs: [{ id: "tab1", name: "1", named: false }] }],
    panes: [{
      pane: "p1", terminal: "t1", tab: "tab1", app: "pi",
      cwd: "/work/project", title: "π - fix API client",
      program: { key: "pi", name: "Pi", agent: true },
    }],
    terminals: [],
  };
  let owners = {};
  const writes = [];
  const api = {
    read: () => snapshot,
    saved: () => owners,
    save: value => { owners = structuredClone(value); },
    rename: (id, name) => {
      writes.push([id, name]);
      const tab = snapshot.spaces.flatMap(s => s.tabs).find(t => t.id === id);
      tab.name = name;
      tab.named = true;
    },
  };
  return { snapshot, api, writes, tab: snapshot.spaces[0].tabs[0], pane: snapshot.panes[0] };
}

test("a native title names an unnamed tab once and follows future harness titles", () => {
  const f = fixture();
  syncNames(f.api);
  syncNames(f.api);
  assert.deepEqual(f.writes, [["tab1", "Fix API Client"]]);
  assert.deepEqual(f.api.saved(), { tab1: { name: "Fix API Client", terminal: "t1" } });
  f.pane.title = "π - review iOS client";
  syncNames(f.api);
  assert.equal(f.tab.name, "Review iOS Client");
});

test("manual rename releases ownership, even for an agent's generic default name", () => {
  const f = fixture();
  syncNames(f.api);
  f.tab.name = "Pi";
  f.pane.title = "π - a different task";
  syncNames(f.api);
  assert.equal(f.tab.name, "Pi");
  assert.deepEqual(f.api.saved(), {});
  assert.equal(f.writes.length, 1);
});

test("initially named tabs stay manual, even an agent's generic launch name", () => {
  const f = fixture();
  f.tab.name = "Claude Code";
  f.tab.named = true;
  syncNames(f.api);
  f.pane.title = "π - new task";
  syncNames(f.api);
  assert.deepEqual(f.writes, []);
  assert.equal(f.tab.name, "Claude Code");
});

test("clearing a manual name hands the tab back to automatic naming", () => {
  const f = fixture();
  f.tab.name = "My label";
  f.tab.named = true;
  syncNames(f.api);
  f.tab.name = "1";
  f.tab.named = false;
  syncNames(f.api);
  assert.equal(f.tab.name, "Fix API Client");
});

test("a late title can arrive after startup without claiming a placeholder", () => {
  const f = fixture();
  f.pane.title = "π - project";
  syncNames(f.api);
  assert.equal(f.tab.name, "1");
  assert.deepEqual(f.api.saved(), {});
  f.pane.title = "π - add SSO";
  syncNames(f.api);
  assert.equal(f.tab.name, "Add SSO");
  f.pane.title = "π - ⠋ - project";
  syncNames(f.api);
  assert.equal(f.tab.name, "Add SSO");
});

test("a manual change after planning wins before the command is sent", () => {
  const f = fixture();
  let reads = 0;
  f.api.read = () => {
    if (++reads === 2) { f.tab.name = "Human's name"; f.tab.named = true; }
    return f.snapshot;
  };
  syncNames(f.api);
  assert.deepEqual(f.writes, []);
  assert.equal(f.tab.name, "Human's name");
});

test("a terminal replaced after planning cannot donate another session's name", () => {
  const f = fixture();
  let reads = 0;
  f.api.read = () => {
    if (++reads === 2) f.pane.terminal = "t2";
    return f.snapshot;
  };
  syncNames(f.api);
  assert.deepEqual(f.writes, []);
});

test("a delayed command stays pending until observed; it is never automatically resent", () => {
  const f = fixture();
  const apply = f.api.rename;
  const requests = [];
  f.api.rename = (id, name) => requests.push([id, name]);
  assert.deepEqual(syncNames(f.api), []);
  syncNames(f.api);
  syncNames(f.api);
  assert.deepEqual(requests, [["tab1", "Fix API Client"]]);
  assert.equal(f.api.saved().tab1.pending.name, "Fix API Client");
  apply(...requests[0]);
  syncNames(f.api);
  assert.deepEqual(f.api.saved(), { tab1: { name: "Fix API Client", terminal: "t1" } });
});

test("an observed manual name during a pending request releases ownership", () => {
  const f = fixture();
  f.api.rename = () => {};
  syncNames(f.api);
  f.tab.name = "Human's label";
  f.tab.named = true;
  f.pane.title = "π - another task";
  syncNames(f.api);
  assert.equal(f.tab.name, "Human's label");
  assert.deepEqual(f.api.saved(), {});
});

test("setting a manual name then clearing it can rearm an unconfirmed request", () => {
  const f = fixture();
  const apply = f.api.rename;
  f.api.rename = () => {};
  syncNames(f.api);
  f.tab.name = "Pause naming";
  f.tab.named = true;
  syncNames(f.api);
  assert.deepEqual(f.api.saved(), {});
  f.api.rename = apply;
  f.tab.name = "1";
  f.tab.named = false;
  syncNames(f.api);
  syncNames(f.api);
  assert.equal(f.tab.name, "Fix API Client");
  assert.equal(f.api.saved().tab1.pending, undefined);
});

test("a synchronous failure leaves no claim and permits a later retry", () => {
  const f = fixture();
  const rename = f.api.rename;
  f.api.rename = () => { throw new Error("Layout unavailable"); };
  assert.equal(syncNames(f.api).length, 1);
  assert.equal(f.tab.name, "1");
  assert.deepEqual(f.api.saved(), {});
  f.api.rename = rename;
  assert.deepEqual(syncNames(f.api), []);
  assert.equal(f.tab.name, "Fix API Client");
});

test("ownership survives a fresh controller but closed tabs are pruned", () => {
  const f = fixture();
  syncNames(f.api);
  syncNames(f.api);
  const reopened = { ...f.api };
  f.pane.title = "π - repair parser";
  syncNames(reopened);
  assert.equal(f.tab.name, "Repair Parser");
  f.snapshot.spaces[0].tabs = [];
  syncNames(reopened);
  assert.deepEqual(f.api.saved(), {});
});

test("two copies sharing ownership do not resend a pending rename", () => {
  const f = fixture();
  const apply = f.api.rename;
  const requests = [];
  f.api.rename = (id, name) => requests.push([id, name]);
  syncNames(f.api);
  syncNames({ ...f.api });
  assert.deepEqual(requests, [["tab1", "Fix API Client"]]);
  apply(...requests[0]);
  syncNames({ ...f.api });
  assert.deepEqual(f.api.saved(), { tab1: { name: "Fix API Client", terminal: "t1" } });
});

test("independent windows converge on the same title and preserve a later manual rename", () => {
  const f = fixture();
  const apply = f.api.rename;
  const requests = [];
  const rename = (id, name) => requests.push([id, name]);
  f.api.rename = rename;
  let otherOwners = {};
  const other = { ...f.api, saved: () => otherOwners, save: value => { otherOwners = structuredClone(value); } };
  syncNames(f.api);
  syncNames(other);
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[0], ["tab1", "Fix API Client"]);
  assert.deepEqual(requests[1], ["tab1", "Fix API Client"]);
  for (const request of requests) apply(...request);
  syncNames(f.api);
  syncNames(other);
  assert.equal(f.tab.name, "Fix API Client");
  assert.equal(f.api.saved().tab1.pending, undefined);
  assert.equal(otherOwners.tab1.pending, undefined);
  f.tab.name = "My manual name";
  f.pane.title = "π - another task";
  syncNames(f.api);
  syncNames(other);
  assert.equal(requests.length, 2);
  assert.equal(f.tab.name, "My manual name");
  assert.deepEqual(f.api.saved(), {});
  assert.deepEqual(otherOwners, {});
});

test("malformed persisted ownership cannot authorize overwriting a manual name", () => {
  const f = fixture();
  f.tab.name = "Custom";
  f.tab.named = true;
  f.api.saved = () => ({ tab1: { name: "Custom" } });
  syncNames(f.api);
  assert.deepEqual(f.writes, []);
});
