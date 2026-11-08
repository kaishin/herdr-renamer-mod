import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, symlinkSync, rmSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function home(t) {
  const path = mkdtempSync(join(tmpdir(), "renamer-install-"));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}
const install = path => execFileSync("python3", ["scripts/install.py", "--home", path], { encoding: "utf8" });
const refused = path => spawnSync("python3", ["scripts/install.py", "--home", path], { encoding: "utf8" });

test("fresh install and repeat update preserve user configuration and extra files", t => {
  const path = home(t);
  writeFileSync(join(path, "settings.json"), "user settings");
  install(path);
  const runtime = join(path, "mods", "Renamer");
  writeFileSync(join(runtime, "notes.txt"), "user notes");
  install(path);
  // Exercise an actual reviewed-source upgrade, not only a no-op reinstall.
  const source = home(t);
  cpSync("scripts", join(source, "scripts"), { recursive: true });
  cpSync("mods/Renamer", join(source, "mods", "Renamer"), { recursive: true });
  const updated = readFileSync("mods/Renamer/main.js", "utf8") + "\n// new revision\n";
  writeFileSync(join(source, "mods", "Renamer", "main.js"), updated);
  execFileSync("python3", [join(source, "scripts", "install.py"), "--home", path]);
  assert.equal(readFileSync(join(runtime, "main.js"), "utf8"), updated);
  assert.equal(readFileSync(join(runtime, "notes.txt"), "utf8"), "user notes");
  assert.equal(readFileSync(join(path, "settings.json"), "utf8"), "user settings");
});

test("an unknown folder or symlink is never adopted or overwritten", t => {
  for (const symlink of [false, true]) {
    const path = home(t);
    mkdirSync(join(path, "mods"));
    const target = join(path, "mods", "Renamer");
    if (symlink) symlinkSync(path, target);
    else { mkdirSync(target); writeFileSync(join(target, "main.js"), "another mod"); }
    assert.equal(refused(path).status, 1);
    if (!symlink) assert.equal(readFileSync(join(target, "main.js"), "utf8"), "another mod");
  }
});

test("a local edit to any owned runtime file aborts the update before replacing it", t => {
  const path = home(t);
  install(path);
  const main = join(path, "mods", "Renamer", "main.js");
  writeFileSync(main, "user customization");
  const result = refused(path);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Local edit/);
  assert.equal(readFileSync(main, "utf8"), "user customization");
});
