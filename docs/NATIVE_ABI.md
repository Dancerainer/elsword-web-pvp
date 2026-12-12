# Native WebAssembly interface for v11

This is the host interface used by `original-source-functions-v11`. For source inputs, per-module builders and the complete loader check, see [Building and checking the native modules](NATIVE_SOURCE_ROUTE.md).

All ten modules export their own `memory` and have zero imports. Each signature below lists WebAssembly scalar parameters in order. For example, `f32 × 3` means three consecutive scalar arguments. A missing return type means the function returns no value. Pointers are byte offsets in that module's memory. A word is four bytes, little-endian. Unless specified otherwise, buffers contain 32-bit floats, including numeric flags and counters. A vector is three floats in XYZ order. Buffer indices start at zero.

Write any inputs before calling the evaluator, then read the result before the next call on that instance. Keep each instance's state separate. Use the linked adapters for bounds checks, enum mappings and dispatch. Some exports support probes or optional callbacks, so instantiation alone exercises only part of the interface.

## Test a single module

From the repository root, replace `PATH_TO_CRITICAL_WASM` with the file to test. This example runs in Node.js without a release manifest, map or server. It checks imports and the critical adapter's ABI guards, then sends one explicit roll through the buffers. The output is a smoke test for the interface. It supplies no independent gameplay evidence.

```sh
node --input-type=module -e "import {readFile} from 'node:fs/promises'; import {instantiateNativeCritical} from './packages/native-source/critical.mjs'; const m = await WebAssembly.compile(await readFile(process.argv[1])); if (WebAssembly.Module.imports(m).length) throw Error('Unexpected imports'); const api = await instantiateNativeCritical(m); console.log(api.evaluate({amount:100, roll:0.5}));" PATH_TO_CRITICAL_WASM
```

## Geometry

[Geometry adapter](../packages/native-source/geometry.mjs) · `createNativeGeometry({bytes, map})`

```text
__wasm_call_ctors()
result_ptr() -> i32
reset()
add_line(f32 × 6, i32 × 6) -> i32
build_line_groups() -> i32
query_nearest(f32 × 3) -> i32
query_line_group(i32) -> i32
distance_between(f32 × 6) -> f32
query_support(f32 × 4, i32 × 2) -> i32
query_down(f32 × 4, i32 × 4) -> i32
query_land(f32 × 4, i32) -> i32
can_pass_up(f32 × 3) -> i32
line_collision(f32 × 13) -> i32
sphere_collision(f32 × 8) -> i32
line_sphere_collision(f32 × 11) -> i32
```

Call the constructors once per instance. For each map, call `reset`, then `add_line` per line, then `build_line_groups`. Each line takes start and end vectors, type, enabled, canDown, before index, next index and canPass. The adapter maps up to 4,096 unique line IDs to zero-based indices, uses −1 for absent neighbors and rejects reciprocal cycles. Use its `TYPES` order for line types.

| Operation | Ordered arguments |
| --- | --- |
| `query_nearest`, `can_pass_up` | position |
| `query_line_group` | line index |
| `query_support` | position, radius, last line index, isMonster |
| `query_down` | position, radius, last line index, downRadius, isMonster, onLine |
| `query_land` | position, radius, last line index |
| `distance_between` | point A, point B |
| `line_collision` | A start, A end, B start, B end, radius |
| `sphere_collision` | attack center, attack radius, defender center, defender radius |
| `line_sphere_collision` | attack start, attack end, attack radius, defender center, defender radius |

A negative status rejects the input. Distance and pass-up return their results directly. The 44-byte result block stores `found` and `nativeIndex` as two i32 values at byte offsets 0 and 4. The point, point A and point B vectors start at offsets 8, 20 and 32. Line-group queries use the first point's X and Y as start and end indices.

## Camera

[Camera adapter](../packages/native-source/camera.mjs) · `instantiateNativeCamera(bytes)`

```text
camera_init(f32 × 9)
camera_point(f32 × 9)
camera_set_tracking(f32 × 8)
camera_advance(f32)
camera_translate(f32 × 3)
camera_test_upside_down(f32)
camera_output_ptr() -> i32
camera_output_count() -> i32
```

Initialize or point with eye, target and up vectors. Tracking takes eye, target, eyeSeconds and targetSeconds. Advance with a nonnegative time step in seconds or translate with an offset vector. The upside-down export is a test hook.

`camera_output_count()` returns 22. Slots 0–14 hold eye, target, up, eye velocity and target velocity. Slots 15–17 hold eye, target and upside-down times in seconds. Slots 18–21 count matrix, view, shake and impact calls at the rendering boundary.

## Commands

[Command adapter](../packages/native-source/commands.mjs) · `createNativeCommands({bytes})`

```text
command_abi_version() -> i32
result_ptr() -> i32
result_count() -> i32
run_callback(i32 × 2, f32 × 11, i32 × 5, f32 × 2, i32, f32, i32, f32 × 3, i32, f32, i32 × 2, f32, i32) -> i32
```

`command_abi_version()` returns 3 and `result_count()` returns 22. The callback returns a handled flag. The adapter defines the state ID table in `names` and encodes held, pressed and dash inputs in `bits`.

| Argument slots | Ordered inputs to `run_callback` |
| --- | --- |
| 0–5 | phase, state ID, elapsed, animation time, previous animation time, one-shot timer |
| 6–12 | velocity X relative to facing, velocity Y, passive X, passive Y, gravity acceleration, maximum gravity speed, scaled walk speed |
| 13–17 | command flags, input mask, facing, grounded, ended |
| 18–23 | Y, jump lock time, canDown, landing Y, last attacker in front, clip duration |
| 24–31 | attack lock time, reattack timer, reattack right, MP, dash jump effect handle, awakening orbs, awakening time remaining, can reawaken |

The phase codes are future 0, event 1, start 2, now 3 and end 4. Output slots 0–9 hold relative velocity X, velocity Y, passive X/Y, flags, state ID, Y, jump lock, previous animation time and one-shot timer. Slots 10–13 count future, event, start and down calls. Slots 14–21 hold attack lock, reattack timer, reattack right, MP, effect-set calls, magic fail calls, disabled camera calls and the dash jump effect handle.

## Commands recovery

[Recovery adapter](../packages/native-source/commands.mjs) · `createNativeCommandsRecovery({base, bytes})` with the baseline commands API as `base`

```text
command_abi_version() -> i32
result_ptr() -> i32
result_count() -> i32
run_callback(i32 × 2, f32 × 11, i32 × 5, f32 × 2, i32, f32, i32, f32 × 3, i32, f32, i32 × 2, f32, i32) -> i32
set_recovery_windows(f32 × 6)
set_recovery_position(f32 × 6)
set_recovery_hand_position(f32 × 3)
recovery_damage_count() -> i32
recovery_damage_kind() -> i32
recovery_damage_position() -> i32
recovery_particle_count() -> i32
recovery_particle_position() -> i32
recovery_source_marker() -> i32
recovery_xxx_particle_mask() -> i32
recovery_manual_damage_calls() -> i32
```

This module implements the same command ABI and reports `recovery_source_marker() == 11`. The adapter routes selected event and now states through the reconstructed callbacks. Other states continue to use the baseline.

Before `run_callback`, supply two event-window triples (input start, input end, state change), the position and direction vectors, then the hand position. A positive damage or particle count makes its position pointer valid for a vector read. Damage kind 1 selects dash-jump ZXX and kind 2 selects XX-down-X. The XXX particle mask uses bits 1, 2 and 4 for the three particle requests. The manual damage counter reports calls the host leaves unsupported.

## Skills

[Skills adapter](../packages/native-source/skills.mjs) · `instantiateNativeSkills(bytes)`

```text
skills_callback_group_count() -> i32
skills_vector_lockon_ptr() -> i32
skills_vector_lockon_words() -> i32
skills_vector_lockon_eval()
skills_effect_hyper_mask() -> i32
skills_eval(i32, f32 × 8, i32 × 3, f32 × 5, i32, f32 × 10, i32 × 2, f32)
skills_output_ptr() -> i32
skills_output_count() -> i32
skills_xcrash_snapshot_ptr() -> i32
skills_xcrash_snapshot_words() -> i32
skills_arc_snapshot_ptr() -> i32
skills_arc_snapshot_words() -> i32
skills_oneshot_timer() -> f32
skills_shadow_snapshot_ptr() -> i32
skills_shadow_snapshot_words() -> i32
skills_drill_snapshot_ptr() -> i32
skills_drill_snapshot_words() -> i32
skills_motion_snapshot_ptr() -> i32
skills_motion_snapshot_words() -> i32
skills_extra_snapshot_ptr() -> i32
skills_extra_snapshot_words() -> i32
```

For v11, `skills_callback_group_count()` returns 70 and `skills_output_count()` returns 33. Select a group in 1–70, prepare any required snapshot, call `skills_eval`, then read the output and the updated snapshot.

| Argument slots | Ordered inputs to `skills_eval` |
| --- | --- |
| 0–8 | group, time, previous time, time step, HP, maximum HP, charge, afterFull, previous HP |
| 9–17 | held, ended, grounded, power, awakening (XCrash hyper flag for group 69), walk cancel, dash cancel, skill cancel, input mask |
| 18–30 | position, rotation, direction, landing Y, isRight, memo, one-shot timer |

Outputs 0–9 hold charge, afterFull, previous HP, state change, effect mask, effect power, sounds, Y offset, common calls and cancellation calls. The adapter skips 10 and reads the callback group at 11. Damage occupies 12–20 (tag, position, rotation, landing Y, power), particle requests occupy 21–28 (tag, position, rotation, landing Y) and slot 29 holds animation time. Slots 30–32 count disabled camera, cut-in and world-color requests. Read the Hyper mask and one-shot timer via their separate functions.

| Groups | Snapshot | Words | Layout reference in the adapter |
| --- | --- | ---: | --- |
| 25–27, 70 | `arc` | 304 | `writeArc`, `readArc` for mixed integer and float fields |
| 28–55 | `shadow` | 48 | `writeShadow`, `readShadow` |
| 56–58 | `drill` | 25 | `writeDrill`, `readDrill` |
| 59–60 | `motion` | 2 | current X speed, passive X speed |
| 61–66 | `extra` | 8 | current X/Y speed, passive X/Y speed, disable gravity, down acceleration, gravity acceleration, damage reduction percent |
| 69 | `xcrash` | 6 | bone position, saved position |

The separate VectorLockOn operation takes 11 floats containing position, manual direction in degrees, target position, curve speed and time step. Read the updated direction from slots 3–5 after `skills_vector_lockon_eval()`.

## Skill values

[Skill values adapter](../packages/native-source/skill-values.mjs) · `instantiateNativeSkillValues(bytes)`

```text
sv_input_ptr() -> i32
sv_input_capacity() -> i32
sv_ability(i32 × 2) -> f32
sv_power(i32 × 2) -> f32
sv_increasing(f32) -> f32
sv_buff_fixed(f32 × 2) -> f32
sv_buff_relation(f32 × 3) -> f32
sv_buff_percent(f32 × 2) -> f32
sv_buff_interval(f32 × 3) -> i32
sv_buff_interval_sum() -> f32
```

`sv_input_capacity()` returns 30. Copy contiguous Lua table entries 1 through N into slots 0 through N−1. Pass level and N to `sv_ability` or `sv_power`. The increasing-rate function takes one rate. Fixed and percent buffs take a value and resistance. Relation buffs take attack, multiplier and resistance. For an interval, pass accumulated time, target and time step. Read the trigger flag from the return value and the updated sum from `sv_buff_interval_sum()`.

## Effect random

[Random adapter](../packages/native-source/effect-random.mjs) · `instantiateNativeEffectRandom(bytes)`

```text
er_abi() -> i32
er_rand_max() -> i32
er_draws() -> i32
er_float(f32 × 2, i32) -> f32
er_int(i32 × 3) -> i32
```

ABI 1 uses scalar calls. Pass minimum, maximum and an explicit host draw in 0–32,767 to the float or integer function. `er_rand_max()` returns 32,767. Read `er_draws()` for draw usage. Keep the draw sequence with the replay inputs.

## Nasod

[Nasod adapter](../packages/native-source/nasod.mjs) · `instantiateNativeNasod(bytes)`

```text
ns_abi() -> i32
ns_input() -> i32
ns_output() -> i32
ns_eval(i32)
```

ABI 1 uses `ns_input()` and `ns_output()` as pointers. The input is 20 floats. `ns_eval` selects guard 0, start 1, timer 2 or end 3. Supply the random draw explicitly.

```text
 0–9   stateId, footOnLineNow, attackerFrontFuture, hyperRemaining, level,
       gauge, parrying, canParry, guardRemaining, attacking
10–19  superArmor, held, grappled, riding, elapsed, helperLive, right,
       random, damageFlags, extraType
```

The adapter allocates a view of 24 output floats. It reads 0–10 as guarded, stateEligible, parrying, canParry, guardRemaining, gauge, level, attacking, delayedAttack, delayAttackTime and attackTime. Slots 11–17 carry helper scale, guard animation, X/Y offsets, small-character animation, sound calls and restoration flag. Slots 18–20 contain outline RGB. The adapter ignores 21–23.

## Critical

[Critical adapter](../packages/native-source/critical.mjs) · `instantiateNativeCritical(bytes)`

```text
nl_phase(i32 × 2) -> i32
nl_revenge(i32 × 2) -> i32
nc_abi() -> i32
nc_input_count() -> i32
nc_output_count() -> i32
nc_input_ptr() -> i32
nc_output_ptr() -> i32
nr_evaluate(f32, i32 × 5) -> f32
nc_evaluate()
```

ABI 1 takes 19 floats at `nc_input_ptr()`. Supply a roll in [0, 1] and a damage type in 0–5.

```text
 0–6   amount, criticalRate, criticalAttack, passiveCriticalRate,
       magicCriticalRate, magicCriticalDamage, shadowCriticalRate
 7–14  roll, antiCriticalRate, unitAntiCriticalRate, criticalDefence,
       panicTime, panicRate, damageType, extraCriticalRate
15–18  headX, headY, headZ, extraCriticalDamage
```

Call `nc_evaluate()` and read 10 floats at `nc_output_ptr()` in the order amount, critical flag, red flag, effect position XYZ, sound calls, effective rate, defender roll and critical attack.

`nr_evaluate` returns reduced damage given amount, integer percent, penetrate, ignore state defence, guard and integer guard percent. `nl_phase` takes charging and phase (start 1, end 2). `nl_revenge` takes charging and canRevenge and returns none 0, revenge 1 or avoid 2.

## Mana Break

[Mana Break adapter](../packages/native-source/mana-break.mjs) · `instantiateNativeManaBreak(bytes)`

```text
mb_abi() -> i32
mb_input_ptr() -> i32
mb_output_ptr() -> i32
mb_input_count() -> i32
mb_output_count() -> i32
mb_evaluate(i32)
```

ABI 1 takes 17 floats at `mb_input_ptr()`. The adapter encodes flags as 0 or 1 and accepts damage types 0–6.

```text
 0–8   mp, mpMax, charge, availableMax, chargeRate, canCharge, active,
       pendingCost, elapsed
 9–16  noDetonation, blockedByBuff, heldZ, heldX, grounded, fromFront,
       backY, damageType
```

Pass frame 0, event 1, request 2, consume 3 or down 4 to `mb_evaluate`. Read 13 floats at `mb_output_ptr()` in the order MP, charge, availableMax, canCharge, active, pendingCost, triggered, state, vertical velocity, hit stop, impact effect, maximum charge and minimum charge. State IDs map to none 0, down front 1, down back 2 and invincible air down 3.

## Full runtime checks

The [v11 loader](../packages/native-source/runtime.mjs) requires manifest schema 1, reference commit `a8438f3ed18dd6f0944793de6c0d8bb9334e9633`, a schema 1 seal with ten modules and the expected eight source-contract digest entries. The manifest content digest is SHA-256 over UTF-8 JSON after removing the top-level `seal`, recursively sorting object keys and retaining array order. The loader checks each module's SHA-256 against its record, rejects imports and requires the skills Hyper export and 70 callback groups. Mana Break also needs its paired source and compilation metadata.

A module can pass a standalone adapter test and still fail the complete release check. For example, replacing a WASM file changes its digest. Keep the matching manifest and module set together. When developing a new implementation, test it through the standalone adapter and record its own provenance. Reproducing a function signature does not establish the source history or behavior of a reference build.
