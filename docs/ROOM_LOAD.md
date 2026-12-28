# Room worker performance and compatibility

An online local-owner room uses a separate Node process. The coordinator validates the asset inventory once, installs the same profession rules used by the simulator, and sends a compressed rule catalog, presets, native modules and the selected map over trusted parent IPC. Each worker opens the profiles it needs, including cross-profession references. The decoded objects belong to that room. No network data is decoded as a V8 object.

Only the full simulator advances animation-driven movement and samples combat poses. Offline play and server-authoritative simulation retain that path. Local-owner rooms still check the map and profession versions, player identity, sequence, life, lockouts and input limits. They retain scoring, respawns, disconnect handling and room results. The optimization grants clients no new authority. Updates for recipients at the same life epoch share serialization work within one broadcast.

Set `WEB_PVP_ROOM_CATALOG=0` and restart the server to retain separate processes with the full asset loader. Wait for matches to drain before restarting. Keep the previous client, server and matching update catalog for version rollback.

## Local measurements

Node 24 on Windows, pinned v11 assets, RF + LK versus GM + MM, seed 2016, Sander Garpai Rock. Each room used a two-second warmup followed by a five-second replay at 60 simulation steps per second. Medians across three runs per room count follow. Room startup starts after coordinator initialization. The coordinator took 8.26 s to initialize on this run.

| Concurrent rooms | Open all rooms | Worker RSS | RSS including coordinator | Local RPC p95 | Local RPC p99 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 481 ms | 148 MiB | 578 MiB | 6.74 ms | 7.80 ms |
| 2 | 559 ms | 296 MiB | 727 MiB | 7.67 ms | 9.72 ms |
| 4 | 916 ms | 594 MiB | 1,025 MiB | 8.79 ms | 11.82 ms |

All 9,849 reports were accepted with 2,541 actions and 37,170 prepared packets. The trace SHA-256 was `d51ddbf91d332564efebcc36b2d02396617f471811f5fe092583f71b860bcb8b`. The host averaged 53.6% CPU during this run. Earlier, the host reached 100% while other work was running and a four-room trial failed with one `room-worker-input-busy` rejection. The input limits are unchanged. Maintain CPU headroom and size capacity using tests on the deployment host.

This measures worker RPC and packet preparation. The resident memory totals can double count shared pages. Network transit, rendering and feedback from remote clients are outside this measurement. The comparison uses the existing Web simulation as its reference. The later client drawing update passed the same lifecycle and combat checks. The timing table records the server candidate before that client update.

## Client rendering and memory

The Web client batches compatible Add particle, weapon and mesh passes in their original transparent order. It keeps separate draw paths for incompatible transforms and interleaved effects. Practice mode prepares the bounded Cannon Blade and Psychic Storm bursts only when equipped. This does not increase reservations for every online player.

For stock Add assets the renderer can sample just the ancestors of the needed collision and attachment bones. Other consumers use the full sampler by default. Source geometry, contact rules, skill timing and the network format are unchanged. Only matching private rigid GLB materials can reuse a texture wrapper. The loader keeps animated UVs, prism effects, character materials and conflicting aliases on the general path.

The target of 80 FPS gives a frame budget of 12.5 ms. Simultaneous Add casts can exceed that budget. The headless checks below exercise correctness and lifetime management. They do not establish a sustained frame rate or a GPU memory limit.

After a build, deploy matching client and server versions together. Existing connections may have a different program fingerprint.

## Reproduction

With a verified runtime available, set `WEB_PVP_ASSET_ROOT` to its asset directory, then run the following from the repository root.

```sh
node --test tests/server/room-asset-catalog.test.mjs tests/server/room-packet-serialization.test.mjs
node --test tests/server/room-catalog-parity.test.mjs
pnpm run test:client:runtime
node tools/validation/measure-room-load.mjs --mode=both --rooms=1,2,4 --runs=3
```

The client runtime checks load real character, effect and animation assets from the same directory. They verify the original draw order, per-part transforms, shared buffers and disposal. They also check that entering free practice or equipping Cannon Blade or Psychic Storm prepares the relevant finite burst without increasing the multiplayer allocation. An explicit root with missing files fails the affected tests. The optional `WEBPVP_CHARACTER_ASSETS` override takes precedence for standalone client tests. These headless checks do not measure browser frame time.

The full comparison needs several GiB of free memory. Save the JSON output and the diagnostic stream separately. Check the resource, native and input trace digests before comparing trials.
