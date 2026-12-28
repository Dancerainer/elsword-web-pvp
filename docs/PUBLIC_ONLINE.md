# Host a server

Follow the [installation instructions](../README.md#host-the-full-twelve-class-game) through the build step. Run `pnpm run runtime:install` to download and verify the runtime in advance. The following PowerShell example uses an illustrative hostname and a local reverse proxy.

```powershell
$env:WEB_PVP_PORT = '4196'
$env:WEB_PVP_HOST = '127.0.0.1'
$env:WEB_PVP_PUBLIC_ORIGIN = 'https://pvp.example.org'
$env:WEB_PVP_RESOURCE_DELIVERY = '1'
$env:WEB_PVP_ACCOUNT_ROOT = Join-Path $PWD 'runtime/accounts'
pnpm start
```

Point your reverse proxy at the configured bind address and port. Forward WebSocket upgrades and streaming responses. Use one externally reachable HTTP(S) origin for the login page and API. `WEB_PVP_PUBLIC_ORIGIN` must match the browser origin, including a non-default port if used. Keep `WEB_PVP_RESOURCE_DELIVERY=1` for authenticated browser clients, especially when binding to a non-loopback interface. Existing deployments should also check their saved resource delivery setting in the admin panel. Packaged clients read matching assets from their installation.

Set `WEB_PVP_RTC_ICE_SERVERS` to a JSON array of ICE server settings for your own deployment when using WebRTC. `WEB_PVP_NETWORK_PEER_MODE` selects the transport mode. The relay path supports peers that cannot connect directly. The [network guide](ONLINE_NETWORK.md) describes ownership and recovery.

For expiring TURN credentials, configure `WEB_PVP_RTC_TURN_URLS`, `WEB_PVP_RTC_TURN_SECRET`, and optionally `WEB_PVP_RTC_TURN_TTL_SECONDS`. The [protocol update guide](NETWORK_PROTOCOL_UPDATE.md) explains server-side secrets, refresh behavior, limits, and validation. Keep the shared secret outside the source checkout.

Keep accounts and server-side settings in a private persistent directory. The development server reports the location of its generated local credentials at startup. Package a client with the same build and resource hashes as the server. Players select the server through `server-config.json` or `WEB_PVP_SERVER_URL`.

## Environment settings

Set these variables in the server process environment before startup. Prefix each name in the table with `WEB_PVP_`. Existing `RF_` settings still work, including those in older service units. You can migrate one setting at a time. To keep an older server available for rollback, retain the legacy variables with matching values.

For each setting, the server checks the new name first. An empty value or `0` takes precedence over the legacy value. Each option then applies its own defaults and validation. For example, an empty `WEB_PVP_PORT` selects the default port, while `WEB_PVP_PORT=0` asks the OS to assign a port. Remove the new variable to use the legacy value again. Keep secrets, local paths and logs out of public issue reports.

| Name after the prefix | Purpose and defaults |
| --- | --- |
| `HOST`, `PORT` | Bind to `127.0.0.1` on port `4196` by default. |
| `PUBLIC_ORIGIN`, `TRUST_LOOPBACK_PROXY` | Set the browser origin. Only enable proxy trust with `1` when a trusted local proxy controls forwarding headers. |
| `ACCOUNT_ROOT`, `CLIENT_UPDATE_ROOT` | Accounts default to `runtime` and updates to `runtime/client-updates`. With a custom accounts directory, updates default to a sibling named `client-updates`. |
| `ASSET_ROOT`, `RUNTIME_ARCHIVES` | Select an extracted runtime or a folder of release archives for local installation. |
| `REQUIRE_FULL_ROSTER`, `RESOURCE_DELIVERY` | Use `1` to require all professions or to enable resource delivery at startup. See launcher behavior below. |
| `ROOM_CATALOG` | Isolated local-owner rooms load prepared rules by default. Set to `0` and restart to load the full asset set in each process during rollback. This keeps worker isolation. |
| `ROOM_WORKERS`, `ACCESS_LOG` | Use `0` to disable worker processes or `1` to enable access logging, respectively. Access logs may contain account names. |
| `NETWORK_PEER_MODE`, `ONLINE_EVENT_TRANSPORT` | Peer mode defaults to `hybrid` and also accepts `relay`. Events default to `sse` and also support `poll`. |
| `RELAY_PACER_INTERVAL_MS`, `RELAY_PACER_MODE` | Defaults are `50` ms and `adaptive`. Other modes are `bounded` and `strict`. |
| `EGRESS_BYTES_PER_SECOND` | Override the client update bandwidth budget. |
| `RTC_ICE_SERVERS` | JSON array of client-visible ICE server entries. Defaults to `[]`. |
| `RTC_TURN_URLS`, `RTC_TURN_SECRET`, `RTC_TURN_TTL_SECONDS` | Supply a JSON URL array together with the private signing secret. Temporary credentials default to 600 seconds. |
| `RTC_STUN_HOST`, `RTC_STUN_PORT` | The optional STUN sidecar defaults to loopback. It stays disabled until you set a UDP port from 1 to 65535. |

`pnpm start` always requires the full roster. A verified `--client` directory takes precedence over both asset root variables. Without an explicit root, the launcher checks local artifacts before using the runtime installer. It enables delivery by default for loopback hosts. Directly running `node apps/server/dev-server.mjs` requires explicit opt-in for delivery. Saved administrator settings still apply.

Windows launchers set both forms of the options they manage for their child process. For example, the port passed to a launcher takes precedence over either inherited port variable. The packaged client's `WEB_PVP_SERVER_URL` setting is independent of server configuration.
