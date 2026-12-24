# Network protocol update

## Adaptive relay and reliable action delivery

These local experiments compare the changes below with `eecb518`. The default three-frame owner report schedule, wire format, action ordering and combat rules are unchanged. The [December 18 review](#input-queues-and-relay-timing) describes the earlier one-tick policy.

### Relay settings

At the default 50 ms interval, `WEB_PVP_RELAY_PACER_MODE` controls ordinary movement independently for each source and receiver.

| Mode | Behavior |
| --- | --- |
| `strict` | Wait for the full interval between sends. |
| `bounded` | Allow an isolated report up to one simulation tick early on an idle transport. |
| `adaptive` (default) | Start with bounded timing. After two recent ordinary deliveries in the same life with at least three frames of progress, allow up to two ticks of cumulative lead against the 50 ms slots. |

Adaptive timing keeps ordinary sends at least two ticks (33.33 ms) apart and retains the long-run 20 Hz budget. Reports less than one tick apart cannot request an earlier timer. A replacement or a busy receiver at that timer keeps the original deadline. Each source still has at most one pending movement update. A fresh direct receipt cancels pending work and resets the history. Life and controller edges remain immediate. Non-default intervals, including `WEB_PVP_RELAY_PACER_INTERVAL_MS=33`, always use strict timing. Changing this interval alone does not increase the client's report frequency.

Run `node tools/validation/measure-relay-pacing.mjs` for the seeded 1,200-report experiment described below. The table compares bounded and adaptive timing. Wait measures the server queue for delivered reports. Source age includes coalescing.

| Arrival jitter | Mean wait, ms | P95 wait, ms | Mean source age, ms | P95 source age, ms | Delivered |
| --- | ---: | ---: | ---: | ---: | ---: |
| None | 0 to 0 | 0 to 0 | 54.54 to 54.54 | 77 to 77 | 1,200 to 1,200 |
| +/-5 ms | 0 to 0 | 0 to 0 | 54.39 to 54.39 | 77 to 77 | 1,200 to 1,200 |
| +/-15 ms | 7.12 to 0.50 | 23 to 4 | 61.21 to 54.59 | 85 to 82 | 1,200 to 1,200 |
| +/-25 ms and periodic blocking | 15.80 to 6.48 | 41 to 35 | 74.81 to 65.77 | 123 to 121 | 1,146 to 1,151 |

### Local transport comparison

Run `node tools/validation/measure-relay-loopback.mjs --seconds=12 --rounds=2`. Two authenticated clients use a WebSocket upload and gzip SSE delivery in an isolated 1v1 room. The proxy adds 30 ms plus or minus 15 ms per TCP read in each direction with a shared 625,000 B/s downstream limit. The second round reverses the order of the five configurations. Read boundaries, compression, OS timers and CPU scheduling vary between runs.

One scripted owner moves and turns once a second. Source age is the time since the newest received pose was submitted to the sending client, sampled every 5 ms after a 500 ms startup window. The test checks action IDs in order, the last pose and drained acknowledgments. Traffic includes protocol framing, heartbeat requests and the final drain. It excludes setup, IP headers, rendering and public network conditions.

The two Windows runs on Node.js 24.24.0 produced the following results. Each row combines two equal observation windows. P95 values are shown separately for each run. Byte counts cover both clients upstream and just the receiving client downstream.

| Mode | Source Hz | Mean age, ms | P95 age, ms | Poses received / sent | Upstream B | Receiver B |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Strict 50 ms | 20 | 152.3 | 211.75 / 194.15 | 409 / 480 | 109,945 | 34,145 |
| Bounded 50 ms | 20 | 141.8 | 188.34 / 187.72 | 436 / 480 | 106,802 | 35,059 |
| Adaptive 50 ms | 20 | 127.5 | 172.80 / 157.45 | 469 / 480 | 107,401 | 35,898 |
| Strict 33 ms | 20 | 122.9 | 154.55 / 153.59 | 480 / 480 | 107,777 | 36,038 |
| Strict 33 ms | 30 | 131.7 | 169.46 / 168.07 | 568 / 720 | 152,129 | 39,179 |

All 120 scripted actions arrived once and in order. Relative to bounded timing, adaptive timing reduced mean age by about 14 ms with 2.4% more receiver bytes. Strict 33 ms gave the lowest age here but permits sustained traffic above 20 Hz from a dense source. It remains optional. Raising the source to 30 Hz increased upstream bytes by about 42% over the adaptive default. These short runs establish neither a WAN improvement nor a reduction in upload acknowledgment time.

### Reliable action queue

The sender checks for eligible small actions when a queued Buff snapshot starts compression. An action can use the existing raw byte allowance at that point, including when a large action previously held the encoder. Earlier actions, fragments, life checks and channel backpressure still take precedence. Sending raw can cost more bytes when compression would have finished quickly. This change affects the application queue before SCTP transmission. It cannot bypass a lost packet already in the ordered channel.

In the controlled codec test, a 15,097 B action held the encoder until 64 ms. A snapshot and a 727 B action arrived at 50 ms. The small action left at 64 ms instead of the 100 ms pump. Its local wait fell from 50 to 14 ms. Both runs sent three messages totaling 2,480 B, with the snapshot at 144 ms.

The sender also recognizes a pending snapshot by life, revision and source frame. It starts the retry clock on actual transmission. With a 750 ms codec hold, four copies totaling 776 B fell to one 194 B snapshot. A missing acknowledgment still caused a retry after 250 ms and a new revision retained its own send. Run `node --test tests/unit/transport-critical-v55.test.mjs` to exercise these cases with controlled data channels and clocks.

A 2v2 fixture uses one real sender and three simulated peer channels. Two peers received the actions at 64 ms. The third drained after its buffer cleared at 250 ms. Each peer decoded both action IDs in order, received one snapshot and acknowledged its own ledger independently.

### Concurrent room workers

Set `WEB_PVP_ASSET_ROOT` to a prepared twelve-profession runtime and run `node tools/validation/measure-room-load.mjs`. The tool creates a deterministic RF, LK, GM and MM trace from a fight snapshot and replays it through production 2v2 child processes. Each stage warms up for two seconds and measures five seconds. Checks cover cross-room rejection, action and hit receipts, packet preparation for the three other players, empty queues and child exit. The benchmark excludes sockets, rendering and peer feedback.

The Windows run used Node.js 24.24.0 on a 16-logical-processor host, Garpai Rock, seed 2016 and the trace with SHA-256 `d51ddbf91d332564efebcc36b2d02396617f471811f5fe092583f71b860bcb8b`. The tool also prints the program, native module and resource identities. Input time runs from coordinator submission to the worker's reply. CPU is expressed as a percentage of one logical processor, summed for the workers. RSS sums per-worker sampled peaks, which can occur at different times. The event loop column shows the worst one-second worker P95 and includes the 20 ms histogram sampling interval.

| 2v2 rooms | Accepted / submitted | Input P95 / P99, ms | Worker CPU | Worker RSS, MiB | Loop P95, ms | Coordinator CPU | Coordinator RSS, MiB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 469 / 469 | 7.50 / 10.21 | 14.0% | 882 | 31.98 | 17.8% | 689 |
| 2 | 938 / 938 | 7.82 / 9.63 | 21.4% | 1,768 | 31.82 | 8.1% | 701 |
| 4 | 1,876 / 1,876 | 9.47 / 12.46 | 68.0% | 3,259 | 31.67 | 13.7% | 714 |

Four rooms prepared 7,080 recipient packets and acknowledged 484 actions. The peak pending count per worker including warmup was six. Starting four workers in pairs took 23.7 seconds before the ready gate. Worker memory and startup deserve attention as room counts grow. This short trace did not show CPU saturation or a growing input backlog. It gives no production room limit or evidence that a thread pool would reduce resident memory. The current design keeps process isolation.

## Input queues and relay timing

The December 18 review used public commit `c55e3b4` as the baseline. The wire format, client capabilities, combat rules and authority model are unchanged.

### Room admission

The coordinator used to reserve 128 KiB per input until its worker replied. It now uses the HTTP body length, decompressed WebSocket JSON length or EWNB expansion count. The server measures these sizes independently of any client fields. For compact uploads the size includes the reconstructed owner report. The validator returns its UTF-8 byte count, so the coordinator only measures the remaining envelope. EWNB object members with undefined values count as null for queue admission because IPC retains those keys. These counters describe decoded payloads. They exclude V8 overhead and IPC framing.

Limits remain 128 KiB per input, 4 MiB pending per room, 64 pending inputs per room and 16 per player. Calls without a valid size reserve 128 KiB. Four players submitting 16 small inputs each in a controlled worker burst now fit all 64 requests. The old byte budget admitted 32. A production WebSocket has at most eight concurrent submissions, so four such sockets alone could reach 32 but could not exceed it. The worker test measures admission headroom, not a doubling of match capacity.

The receive path also skips joining socket buffers when a read begins on a frame boundary and skips fragment assembly for complete frames. Unmasking still creates a private payload. The tests cover split reads, mixed frames, interleaved ping, invalid input and bounded decompression.

### Ordinary relay movement

In the bounded mode at 50 ms an idle receiver can take an isolated movement sample up to one simulation tick (16.67 ms) early. The pacer tracks the original slot to prevent repeated advances from increasing the sustained rate. A separate deadline limits the next scheduled wait to one interval from the actual send. Pending movement, a nonempty poll mailbox, an SSE batch or flush in progress, and output pressure disable early delivery. Life and controller edges retain their immediate path. The decision still checks the current lease, epoch and peer receipts. Custom intervals such as 33 ms keep strict pacing.

Run `node tools/validation/measure-relay-pacing.mjs` to replay the comparison. Each row uses a 60-second input trace with 1,200 ordinary samples, 30 ms of fixed transit, seeded jitter and a writable receiver. The last row adds 100 ms of ordered blocking every 40 samples. Wait is time spent in the server pacer for delivered samples. Age measures the latest delivered source timestamp every millisecond, including gaps caused by coalescing.

| Injected timing | Mean wait, ms | P95 wait, ms | P95 age, ms | Samples sent |
| --- | ---: | ---: | ---: | ---: |
| No jitter | 0 to 0 | 0 to 0 | 77 to 77 | 1,200 to 1,200 |
| +/-5 ms | 5.15 to 0 | 10 to 0 | 82 to 77 | 1,200 to 1,200 |
| +/-15 ms | 15.41 to 7.12 | 29 to 23 | 92 to 85 | 1,200 to 1,200 |
| +/-25 ms with blocking | 21.35 to 15.80 | 47 to 41 | 123 to 123 | 1,143 to 1,146 |

An early send may prevent coalescing. For arrivals at 0, 40 and 49 ms, strict pacing sends the last pose at 50 ms. The new policy can send the middle pose at 40 ms and the last at 90 ms. The existing 33 ms option further reduced mean wait in the blocked trace to 3.24 ms but sent 1,166 samples and allows a higher sustained rate under dense input. These virtual-clock experiments exclude compression, socket writes, downstream transit and rendering. They cannot predict cross-ISP latency.

### Upload checkpoints

The production client now compares detached scalar snapshots of the same actor, fired ID, Buff and effect fields in order. It avoids hash collisions and skips capturing the snapshot when direct deferral is disabled. The separate v40 experiment still includes additional resource fields.

Run `node tools/validation/measure-upload-checkpoints.mjs` for the local comparison. With the tracked MM simulation fixture and 44 effects, median capture and comparison cost fell from 9.54 to 3.27 microseconds on Node.js 24.24.0 over nine alternating trials. With effects removed it fell from 0.54 to 0.14 microseconds. This measures one scheduling decision. Overall frame time and player experience require separate testing.

### Scope of the review

The current WebSocket carries upload receipts and a welcome. Negotiated small receipts already bypass synchronous gzip. The authenticated SSE or poll lease carries downstream state and survives socket recovery. Replacing both transports, changing compression, splitting reliable RTC control or pooling workers would require new interoperability, ordering, pressure and fault-isolation measurements. STUN and TURN remain deployment choices.

Current combat playback v1 already advances remote actors on fixed ticks and bounds motion projection. The three-sample filter in the older actor clock also informs historical contact checks in that mode. This update leaves both movement models, hit confirmation and the 400 ms age limit intact. Cross-frame skill and movement enforcement would require verified exceptions for each profession, map and lifecycle transition.

## Compact movement and owner receipts

Peers with a reliable RTC control channel advertise `motionTupleVersion: 1` in the existing hello and hello-ack messages. Each capable pair sends movement checkpoints as ordered field values. The input envelope carries the match ID and source frame once. Each checkpoint carries its own life, coordinates, velocities, facing, ground and line state, landing position, held movement keys and any supported reaction or locomotion state. A lost checkpoint creates no dependency for the next one. The receiver checks the negotiated version, envelope, field types and current actor life before dispatch. A peer using the previous English client receives the object form. The capability costs 23 extra application bytes per handshake message.

An upload WebSocket requests `textAck=1` and `compactOwnerAck=1`. The server confirms the capability in the transport welcome for that connection. A successful owner acknowledgment with both receipt lists and a complete pose receipt can then use `["a1", matchId, sequence, epoch, frameSeq]`. The sender appends consumed action IDs and hit IDs as needed, including an empty action list before a nonempty hit list. The browser expands the tuple before applying its existing room, life, sequence and receipt checks. Rejections, ignored inputs, incomplete receipts and acknowledgments with extra fields use the full envelope.

The EWNB decoder now returns the decoded payload and its JSON byte count together when a transport requests accounting. Dense messages use the count already computed while enforcing the expansion budget. Packets containing undefined values or array holes retain the existing JSON measurement and limits. The EWNB v1, v2 and v3 byte formats are unchanged.

### Measurements

| Application payload | Previous | Compact | Reduction |
| --- | ---: | ---: | ---: |
| Movement checkpoints, EWNB | 2,874 B | 2,014 B | 29.9% |
| All RTC input-channel messages in the same EWNB trace | 8,113 B | 7,253 B | 10.6% |
| Movement checkpoints, JSON | 11,887 B | 4,410 B | 62.9% |
| All RTC input-channel messages in the same JSON trace | 27,774 B | 20,297 B | 26.9% |
| One positive WebSocket owner receipt with empty ID lists | 188 B | 55 B | 70.7% |

The RTC comparison used 60 simulation frames and the production send path with one capable peer and one legacy-format peer. Each received 20 movement checkpoints across 42 input-channel messages. Counts exclude the separate control-channel handshake and network headers. The receipt comparison captured both representations from an authenticated local WebSocket server in one room. Receipts with consumed IDs have different sizes.

On Node.js 24.22.3, decoding and accounting for 2,500 messages took a median of 82.79 ms with the decoder from commit `43236aec` and 43.06 ms with decoder metadata. The comparison used the same 25 simulator-produced envelopes, three warm-up pairs and nine alternating timed pairs. Run `node tools/validation/measure-network-decode.mjs` to compare the two accounting paths within a single checkout. It validates the byte counts and prints every trial. The corpus requires `artifacts/native/skill-values.wasm` or a path supplied in `RF_CODEC_SKILL_VALUES`. This timing measures local decode work. Network latency and total game CPU require separate measurements.

### Compatibility and recovery checks

On December 1, 2026, isolated Edge 158 browser sessions connected to a local server through its normal authentication, matchmaking, WebSocket, SSE and WebRTC paths. A new client and the previous English client (`43236aec`) exchanged 159 legacy-format movement checkpoints in each direction and admitted all 34 expected actions. The server negotiated compact receipts only with the new client. Two current clients using the server relay also admitted all 34 expected actions.

In a four-client run, one pair lost its RTC connection and its offer, answer and candidate signaling was held for one second. The server delivered actions in both directions during that interval, then the pair rebuilt both native data channels. Across the room, 260 generated actions produced all 780 expected recipient admissions. These same-host sessions used scripted inputs and establish protocol interoperability and recovery. Cross-ISP latency and player experience remain unmeasured.

The twelve-profession browser build passed. The public-source suite passed 58 checks, the focused network suite passed 64, and the expanded network suite passed 439, including the optional archived-client comparisons. The suites overlap. Run `pnpm run test:network` for source-only transport checks and `pnpm run test:network:extended` with the prepared fixtures for the wider suite.

## Previous transport update

This update ports the transport review to the English source distribution. It covers remote action age, WebSocket recovery, authenticated TURN credentials, relay timing, and route diagnostics. The existing configurable server URL and English player text remain the integration baseline.

## Action delivery and recovery

All three production playback construction paths share a 400 ms additional-age limit. Existing life, witnessed-Start, ordering, deduplication, and terminal retirement checks still apply. This permits additional late actions that previously exceeded 250 ms; it does not reduce packet transit time or add an intentional playback delay. Callers can explicitly use `playbackMaxAdditionalAgeMs: 250` for a controlled comparison.

WebSocket reconnect starts at 250 ms and backs off to 500 ms, 1 s, and a maximum of 30 s. A transport welcome does not reset failure credit. Reset requires an application-validated positive acknowledgment after ten seconds on the current connection. Invalid, ignored, stale-room, and stale-life acknowledgments cannot reset it. Existing HTTP fallback stays available during recovery. Output backpressure retains a 25 ms yield and a bounded stall timeout.

The route readout displays P2P, TURN, Server relay, or Checking RTC route. P2P/TURN use the selected ICE candidate path; a connected data channel alone is insufficient. Server relay ACK measures upload acknowledgment and is distinct from peer RTT.

## TURN setup

The server can issue temporary credentials for a separately operated TURN service that supports the shared-secret REST credential convention. Configure the TURN service first, then set these private application environment variables:

```powershell
$env:WEB_PVP_RTC_TURN_URLS = '["turn:turn.example.invalid:3478?transport=udp"]'
$env:WEB_PVP_RTC_TURN_SECRET = '<private shared secret>'
$env:WEB_PVP_RTC_TURN_TTL_SECONDS = '600'
```

Use an actual reachable hostname in your own deployment. Keep the secret in private server settings. `WEB_PVP_RTC_TURN_URLS` and `WEB_PVP_RTC_TURN_SECRET` must be supplied together. TTL defaults to 600 seconds and accepts whole seconds from 60 through 86400. The static `WEB_PVP_RTC_ICE_SERVERS` list is combined with temporary TURN entries and validated against the existing ICE limits.

An authenticated session receives an anonymous random tag, expiring HMAC-SHA1 credentials, and a refresh interval. `/api/online/ice` requires the current session and page identity, and allows ten requests per minute. New or rebuilt peers refresh credentials when needed. Concurrent peer constructions share one refresh; a failed refresh retries after five seconds. A cleared match cannot install a peer from a late refresh. Healthy peer connections are not restarted merely to fetch credentials.

The credential convention is documented by [coturn](https://github.com/coturn/coturn/blob/master/README.turnserver). TURN packet forwarding is specified by [RFC 8656](https://datatracker.ietf.org/doc/html/rfc8656). This source update provides credential integration; the deployment supplies its TURN service, network access, and private configuration.

## Explicit timing experiments

| Setting | Default | Experiment |
| --- | --- | --- |
| Server relay pacer | 50 ms | `WEB_PVP_RELAY_PACER_INTERVAL_MS=33`; valid range 16-100 ms |
| Ordinary owner reports | Every 3 frames | `createLocalOwnershipSync({reportEvery: 2})` |
| Server checkpoint while RTC is healthy | 100 ms | `createOnlineClient({uploadCheckpointIntervalMs: 50})`; valid range 0-1000 ms |

Actions and hits retain their critical upload path. The shorter timings are opt-in: they can increase traffic or worsen tail latency under load. Inspect `uploadCheckpointIntervalMs`, `iceRefresh`, and `reportCadence` diagnostics when comparing runs.

## Verification

Run `pnpm run test:source` for the public-source audit and the repository's self-contained source checks. The audit rejects Chinese text in every tracked text file and scans for private paths, configurations, and keys. Run `pnpm run test:network` for the new source-only protocol cases: shared age limits, witnessed Start expiry, retry/backoff, application ACK validation, compression stalls, TURN HMAC vectors, authentication/rate limits, refresh coalescing, and damaged configuration inputs.

Run `pnpm run test:network:extended` for the wider transport suites, including actual HTTP, WebSocket and SSE paths, ordered control delivery, reaction motion, and receiver lifecycle checks. Some require separately supplied resource/native fixtures in `artifacts/`, described in [SOURCES.md](SOURCES.md). Keep those inputs outside Git. Check the same frozen program, input and resource identities when reproducing a result.

Validation on 2026-11-15 used Node.js 24.22.1: 58 source checks, 47 self-contained network checks, and 373 expanded network checks passed with no failures or skips. These sets overlap. The twelve-profession web build also completed. The expanded checks used read-only prepared resource inputs copied into the task's ignored fixture directory; those inputs are not part of the public commit.

The English source checks establish this implementation's behavior. Public-Internet loss, cross-ISP player experience, concurrent-room capacity and original-client fidelity require their own measurements.
