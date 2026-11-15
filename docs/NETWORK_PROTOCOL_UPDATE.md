# Network protocol update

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
