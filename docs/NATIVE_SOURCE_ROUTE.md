# Native modules

Selected source consumers compile to WebAssembly behind explicit host interfaces. Geometry, camera, commands, skills and other modules provide narrow functions used by the headless and browser runtimes. Their manifests record identities and dependencies.

The local first-hit arena runs from checked-in JavaScript and needs none of these binaries. The full twelve-profession client checks ten modules and their release manifest. Extracted KOM data cannot supply the C++ inputs for that build.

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

The consumers specify the export names, buffer layouts and runtime checks. For example, critical ABI 1 exposes a 19-float input buffer and a 10-float output buffer. The public build scripts describe how project adapters compile against pinned reference sources. Commands recovery also uses reconstructed logic; skills combines reference functions with reconstructed callbacks. The full runtime checks module hashes, version contracts and the absence of external WASM imports. Matching one module's export layout is insufficient to validate a complete release.

Use a private source cache that matches the contracts. Set up the reference checkouts and an appropriate Zig executable, then build from the repository root.

```sh
python tools/native/build_runtime.py --zig <zig-executable> --source-cache .cache/native-source-runtime
```

Individual module builds support `--geometry-only`, `--commands-only` and `--skills-only`. Retain the hashes of unrelated modules and verify the resulting native manifest with the consuming runtime. Versioned reference code can establish the behavior of a compiled function under a harness. Independent target measurements are required to confirm the behavior of the full 2016 client.
