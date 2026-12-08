# Local arena and resource import

The public arena uses the repository's RF profile and JavaScript combat simulation. It supports practice and two independent browser players. It ends on the first damaging hit. The courtyard is drawn locally; it does not download game art. All HTTP traffic stays on the selected server.

## Use your extracted NA resources

Use the original binary contents of the extracted KOM entries. Pass the directory that contains the raw files or their archive subdirectories. Keep decoded text and other client versions outside that directory. For the verified selection you need RF body, weapon, motion and texture files, the roof's scene and collision declarations, and its mesh, texture and audio dependencies. Identical duplicate files are accepted; conflicting versions are reported by resource name.

With Node.js 24, pnpm 10 and Python 3.11 or newer:

```sh
pnpm install --frozen-lockfile
pnpm build
python -m pip install numpy pillow
python tools/assets/import_local_arena.py "/path/to/extracted" --loose "/path/to/client/loose-files"
pnpm start:arena
```

Omit `--loose` if all dependencies are in the extracted tree. Select **Wally's Castle Roof** in the stage selector. The importer writes a new local pack under the ignored artifacts directory. A failed import preserves the previous selection. The stage uses the original collision lines and opposing team starts. RF uses the converted character mesh and animation clips. The rules and hit shapes remain those of the public first-hit arena.

The full game's launcher, account service, matchmaking, classes, skills and sealed native runtime remain available through the existing full server entry. See [native modules](NATIVE_SOURCE_ROUTE.md) for the inputs used by that build.
