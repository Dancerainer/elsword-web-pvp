# Building and checking the native modules

The full twelve-profession client loads ten WebAssembly modules and a matching `native/manifest.json`. The browser and headless runtime share the [same loader](../packages/native-source/runtime.mjs). The local first-hit arena runs from checked-in JavaScript without these binaries.

* **I want to run the game.** Follow [the quick start](../README.md#host-the-full-twelve-class-game). The server automatically installs the matching modules and game assets.
* **I already have the other prepared assets.** Download [native.tar.gz](https://github.com/Dancerainer/elsword-web-pvp/releases/download/runtime-v11-20261213/native.tar.gz), verify SHA-256 `de7aa6baadcb21f8e9ae0282fbef75ad28ee2f5bf34dd4bf0906254b1fe06729` and extract into a fresh asset root alongside your other prepared assets. Keep the ten modules and their matching manifest together. WASM custom sections were removed and the manifest was resealed for these bytes.
* **I have a runtime pack.** Use the [local check](#check-a-runtime-pack) to verify the module set against the loader and a map. No compiler or source cache is needed for this check.
* **I have extracted KOM files.** Those files supply game data. The C++ inputs to the native builders come from separate reference sources. A KOM extraction alone cannot produce the ten modules.
* **I am implementing a module.** Start with the [v11 ABI guide](NATIVE_ABI.md). It lists the WebAssembly signatures, input order, result buffers and a standalone test.

## Check a runtime pack

From the repository root, replace `ASSET_ROOT` with the directory containing both `native/` and `scene/`.

```sh
node tools/verify-public-runtime.mjs ASSET_ROOT
```

With this one argument the [verifier](../tools/verify-public-runtime.mjs) reads local files. It loads the Garpai Rock scene and its collision file, then calls the runtime loader. For the current release, look for `original-source-functions-v11` and all ten module names. If the scene is missing, the check stops before it can load WebAssembly. A successful check covers initialization on that map. Gameplay, accounts and the rest of the assets need separate tests.

## Build entry points

| Module | Public consumer | Build entry under `tools/native/` |
| --- | --- | --- |
| geometry | `packages/native-source/geometry.mjs` | `geometry-build.py` |
| camera | `packages/native-source/camera.mjs` | `run_camera_source.py` |
| commands | `packages/native-source/commands.mjs` | `commands-build.py` |
| commands-recovery | `packages/native-source/commands.mjs` | `build_command_recovery.py` |
| skills | `packages/native-source/skills.mjs` | `build_skill_callbacks.py` |
| skill-values | `packages/native-source/skill-values.mjs` | `build_skill_values.py` |
| effect-random | `packages/native-source/effect-random.mjs` | `build_effect_random.py` |
| nasod | `packages/native-source/nasod.mjs` | `build_nasod_callbacks.py` |
| critical | `packages/native-source/critical.mjs` | `build_critical.py` |
| mana-break | `packages/native-source/mana-break.mjs` | `build_mana_break.py` |

## Source inputs and evidence

All ten modules include reference-derived behavior. Project adapters supply the host interface and data conversion. The release contains the compiled modules. Rebuilding them from source requires the separate reference inputs described below.

The build scripts select functions from a pinned V5 reference and compile them with project adapters. The [reference inventory](../contracts/rf-native-runtime-sources.json) records the commit, relative paths and hashes. Place each matching file under `.cache/native-source-runtime/` at its recorded relative path. Two builders read separate caches, [skill values](../contracts/rf-native-skill-values.json) under `.cache/native-skills-source/` and [effect random](../contracts/rf-native-effect-random.json) under `.cache/native-effect-random-source/`. The public contracts identify these inputs by hash. They cannot recover their contents.

Two modules also use `.cache/reference-combat-fixes-v11/X2GURaven.cpp`. [Commands recovery](../contracts/rf-combo-recovery-source-v11.json) combines baseline command logic with reconstructed callbacks. The [skills builder](../tools/native/build_skill_callbacks.py) takes the three Valkyrie callbacks for groups 61–63 from the reconstruction and uses the fixed V5 reference for other selected functions. This 2026 reconstruction has its own source identity. Neither the reference nor the reconstruction establishes exact behavior in the 2016 target client. The adapters also leave work such as rendering, effect dispatch and supplying random draws to the host.

## How the release was assembled

These are version-specific build steps for maintainers with the matching inputs. **A clean source checkout cannot regenerate the sealed v11 release by running the generic builder.** Use a separate checkout for build experiments. Some builders write to `artifacts/native/` and update contracts even when an output directory is specified. Use Python, Node.js and a Zig executable with the required freestanding WebAssembly C++ target. Replace `ZIG_PATH` with the path to that executable.

### Base release and Mana Break

The [generic builder](../tools/native/build_runtime.py) assembles six base modules, then adds commands recovery, Nasod and critical. Its full build targets the nine-module v8 manifest. The separate [Mana Break builder](../tools/native/build_mana_break.py) produces the binary and compilation records for the tenth module. The [sealing tool](../tools/native/seal_v11_runtime.py) validates those records when adding it to a sealed v8 release to produce v9.

```sh
python tools/native/build_runtime.py --zig ZIG_PATH --source-cache .cache/native-source-runtime
python tools/native/build_mana_break.py --zig ZIG_PATH --source-cache .cache/native-source-runtime --output-dir .cache/native-mana-build
python tools/native/seal_v11_runtime.py --add-mana-break
```

### Skills releases

The separately reviewed v10 release added the skills Hyper effect mask. The [v11 publisher](../tools/native/publish_arc_runtime_v19.py) requires a retained sealed v10 release, its earlier generated skills files under `.cache/native-awakened-skills-v17/`, and two independently built candidates under `.cache/native-archenemy-skills-v19/` and `.cache/native-archenemy-skills-v19-independent/`. It checks both compositions, compares the generated C++ and WASM byte for byte and replaces only the skills module for awakened Arc group 70. See the [Arc contract](../contracts/rf-native-skills-arc-v19.json).

The generic builder rejects full rebuilds of v9 and v10. Its single-module flags (`--geometry-only`, `--commands-only`, `--skills-only`) require retained inputs and cannot modify a sealed v11 release. To check a prepared source build and its private build records in place, run `python tools/native/seal_v11_runtime.py --check-only`. For a packaged runtime, use the [local check](#check-a-runtime-pack) above.
