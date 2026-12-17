# Network protocol update

## Input queues and relay timing

The December 18 review used public commit `c55e3b4` as the baseline. The wire format, client capabilities, combat rules and authority model are unchanged.

### Room admission

The coordinator used to reserve 128 KiB per input until its worker replied. It now uses the HTTP body length, decompressed WebSocket JSON length or EWNB expansion count. The server measures these sizes independently of any client fields. For compact uploads the size includes the reconstructed owner report. The validator returns its UTF-8 byte count, so the coordinator only measures the remaining envelope. EWNB object members with undefined values count as null for queue admission because IPC retains those keys. These counters describe decoded payloads. They exclude V8 overhead and IPC framing.

Limits remain 128 KiB per input, 4 MiB pending per room, 64 pending inputs per room and 16 per player. Calls without a valid size reserve 128 KiB. Four players submitting 16 small inputs each in a controlled worker burst now fit all 64 requests. The old byte budget admitted 32. A production WebSocket has at most eight concurrent submissions, so four such sockets alone could reach 32 but could not exceed it. The worker test measures admission headroom, not a doubling of match capacity.

The receive path also skips joining socket buffers when a read begins on a frame boundary and skips fragment assembly for complete frames. Unmasking still creates a private payload. The tests cover split reads, mixed frames, interleaved ping, invalid input and bounded decompression.

### Ordinary relay movement

At the default 50 ms interval an idle receiver can take an isolated movement sample up to one simulation tick (16.67 ms) early. The pacer tracks the original slot to prevent repeated advances from increasing the sustained rate. A separate deadline limits the next scheduled wait to one interval from the actual send. Pending movement, a nonempty poll mailbox, an SSE batch or flush in progress, and output pressure disable early delivery. Life and controller edges retain their immediate path. The decision still checks the current lease, epoch and peer receipts. Custom intervals such as 33 ms keep strict pacing.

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
$env:RF_RTC_TURN_URLS = '["turn:turn.example.invalid:3478?transport=udp"]'
$env:RF_RTC_TURN_SECRET = '<private shared secret>'
$env:RF_RTC_TURN_TTL_SECONDS = '600'
```

Use an actual reachable hostname in your own deployment. Keep the secret in private server settings. `RF_RTC_TURN_URLS` and `RF_RTC_TURN_SECRET` must be supplied together. TTL defaults to 600 seconds and accepts whole seconds from 60 through 86400. The static `RF_RTC_ICE_SERVERS` list is combined with temporary TURN entries and validated against the existing ICE limits.

An authenticated session receives an anonymous random tag, expiring HMAC-SHA1 credentials, and a refresh interval. `/api/online/ice` requires the current session and page identity, and allows ten requests per minute. New or rebuilt peers refresh credentials when needed. Concurrent peer constructions share one refresh; a failed refresh retries after five seconds. A cleared match cannot install a peer from a late refresh. Healthy peer connections are not restarted merely to fetch credentials.

The credential convention is documented by [coturn](https://github.com/coturn/coturn/blob/master/README.turnserver). TURN packet forwarding is specified by [RFC 8656](https://datatracker.ietf.org/doc/html/rfc8656). This source update provides credential integration; the deployment supplies its TURN service, network access, and private configuration.

## Explicit timing experiments

| Setting | Default | Experiment |
| --- | --- | --- |
| Server relay pacer | 50 ms | `RF_RELAY_PACER_INTERVAL_MS=33`; valid range 16-100 ms |
| Ordinary owner reports | Every 3 frames | `createLocalOwnershipSync({reportEvery: 2})` |
| Server checkpoint while RTC is healthy | 100 ms | `createOnlineClient({uploadCheckpointIntervalMs: 50})`; valid range 0-1000 ms |

Actions and hits retain their critical upload path. The shorter timings are opt-in: they can increase traffic or worsen tail latency under load. Inspect `uploadCheckpointIntervalMs`, `iceRefresh`, and `reportCadence` diagnostics when comparing runs.

## Verification

Run `pnpm run test:source` for the public-source audit and the repository's self-contained source checks. The audit rejects Chinese text in every tracked text file and scans for private paths, configurations, and keys. Run `pnpm run test:network` for the new source-only protocol cases: shared age limits, witnessed Start expiry, retry/backoff, application ACK validation, compression stalls, TURN HMAC vectors, authentication/rate limits, refresh coalescing, and damaged configuration inputs.

Run `pnpm run test:network:extended` for the wider transport suites, including actual HTTP, WebSocket and SSE paths, ordered control delivery, reaction motion, and receiver lifecycle checks. Some require separately supplied resource/native fixtures in `artifacts/`, described in [SOURCES.md](SOURCES.md). Keep those inputs outside Git. Check the same frozen program, input and resource identities when reproducing a result.

Validation on 2026-11-15 used Node.js 24.22.1: 58 source checks, 47 self-contained network checks, and 373 expanded network checks passed with no failures or skips. These sets overlap. The twelve-profession web build also completed. The expanded checks used read-only prepared resource inputs copied into the task's ignored fixture directory; those inputs are not part of the public commit.

The English source checks establish this implementation's behavior. Public-Internet loss, cross-ISP player experience, concurrent-room capacity and original-client fidelity require their own measurements.
