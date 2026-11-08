#!/usr/bin/env python3
"""Install only Renamer runtime files. Refuse collisions and edited owned files."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[1]
FILES = ("main.js", "mod.json", "controller.js", "names.js")
MARKER = ".renamer-install.json"


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def install(home, name):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]*", name):
        raise ValueError("Use a folder name made of letters, numbers, hyphens or underscores")
    source = ROOT / "mods" / "Renamer"
    mods = home / "mods"
    target = mods / name
    hashes = {f: digest(source / f) for f in FILES}
    if target.is_symlink():
        raise ValueError(f"Refusing symlink: {target}")
    if target.exists():
        marker = target / MARKER
        if not target.is_dir() or marker.is_symlink() or not marker.is_file():
            raise ValueError(f"Name already taken: {target}; choose --name RenamerLocal")
        saved = json.loads(marker.read_text())
        if not isinstance(saved, dict) or saved.get("package") != "herdr-renamer" or not isinstance(saved.get("files"), dict) or set(saved["files"]) != set(FILES):
            raise ValueError(f"Not an owned Renamer install: {target}")
        for file in FILES:
            path = target / file
            if path.is_symlink() or not path.is_file() or digest(path) != saved["files"][file]:
                raise ValueError(f"Local edit or missing file: {path}; back up and review manually")
        # Validate the complete update before writing; leave unrelated files alone.
        for file in FILES:
            if digest(target / file) != hashes[file]:
                temporary = target / (file + ".renamer-new")
                with temporary.open("xb") as stream:
                    stream.write((source / file).read_bytes())
                temporary.replace(target / file)
    else:
        mods.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix=".renamer-", dir=mods) as staging:
            stage = Path(staging) / name
            stage.mkdir()
            for file in FILES:
                shutil.copyfile(source / file, stage / file)
            (stage / MARKER).write_text(json.dumps({"package": "herdr-renamer", "files": hashes}, indent=2) + "\n")
            if target.exists() or target.is_symlink():
                raise ValueError(f"Name was taken during install: {target}")
            stage.rename(target)
    (target / MARKER).write_text(json.dumps({"package": "herdr-renamer", "files": hashes}, indent=2) + "\n")
    return target


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--home", type=Path, default=Path(os.environ.get("HERDR_APP_HOME", "~/.config/herdr-app")).expanduser())
    parser.add_argument("--name", default="Renamer")
    args = parser.parse_args()
    try:
        print(install(args.home.expanduser(), args.name))
        print("Runtime copied only. No layout, settings, keys or running window changed.")
    except (ValueError, OSError) as error:
        parser.exit(1, f"{error}\n")
