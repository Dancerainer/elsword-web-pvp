# Host a server

Follow the [installation instructions](../README.md#host-the-full-twelve-class-game) through the build step. Run `pnpm run runtime:install` to download and verify the runtime in advance. The following PowerShell example uses an illustrative hostname and a local reverse proxy.

```powershell
$env:RF_PORT = '4196'
$env:RF_HOST = '127.0.0.1'
$env:RF_PUBLIC_ORIGIN = 'https://pvp.example.org'
$env:RF_RESOURCE_DELIVERY = '1'
$env:RF_ACCOUNT_ROOT = Join-Path $PWD 'runtime/accounts'
pnpm start
```

Point your reverse proxy at the configured bind address and port. Forward WebSocket upgrades and streaming responses. Use one externally reachable HTTP(S) origin for the login page and API. `RF_PUBLIC_ORIGIN` must match the browser origin, including a non-default port if used. Keep `RF_RESOURCE_DELIVERY=1` for authenticated browser clients, especially when binding to a non-loopback interface. Existing deployments should also check their saved resource delivery setting in the admin panel. Packaged clients read matching assets from their installation.

Set `RF_RTC_ICE_SERVERS` to a JSON array of ICE server settings for your own deployment when using WebRTC. `RF_NETWORK_PEER_MODE` selects the transport mode. The relay path supports peers that cannot connect directly. The [network guide](ONLINE_NETWORK.md) describes ownership and recovery.

For expiring TURN credentials, configure `RF_RTC_TURN_URLS`, `RF_RTC_TURN_SECRET`, and optionally `RF_RTC_TURN_TTL_SECONDS`. The [protocol update guide](NETWORK_PROTOCOL_UPDATE.md) explains server-side secrets, refresh behavior, limits, and validation. Keep the shared secret outside the source checkout.

Keep accounts and server-side settings in a private persistent directory. The development server reports the location of its generated local credentials at startup. Package a client with the same build and resource hashes as the server. Players select the server through `server-config.json` or `WEB_PVP_SERVER_URL`.
