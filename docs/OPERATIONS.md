# Operating an existing deployment

For local play and offline practice, follow the [quick start](../README.md#host-the-full-twelve-class-game) and run `pnpm start`. For a new deployment, see [Host a server](PUBLIC_ONLINE.md).

The four Windows launchers at the repository root retain their original paths. Each pair manages a different deployment.

| Task | Start | Stop | Required setup |
| --- | --- | --- | --- |
| Control the remote game service over SSH | [Start-Cloud-Server.bat](../Start-Cloud-Server.bat) | [Stop-Cloud-Server.bat](../Stop-Cloud-Server.bat) | An SSH target and an installed `rf-pvp` systemd service |
| Run a prepared Windows server and its tunnel | [start-public-server.bat](../start-public-server.bat) | [stop-public-server.bat](../stop-public-server.bat) | A prepared release and private `runtime/public-server-settings.json` |

Check the deployment and active matches before stopping a service. Keep credentials, target addresses, account files, settings and runtime logs private.

See [room worker measurements and rollback](ROOM_LOAD.md) before changing capacity or switching loader modes.

## Updating a server with installed clients

A change to `dist/game.js` changes the program version, even for a UI rename. An installed client with a different version can receive `409 client-program-outdated`. A stale update pointer makes `GET /api/client-update` return `404 unavailable`.

1. Prepare the server, client package and update catalog from the same build. Keep the previous server, package and update catalog together for rollback. Retain the catalog for each supported client base so the updater can plan the upgrade.
2. In staging, compare the SHA-256 of the server's `dist/game.js` with `buildSha256` in the packaged `client-manifest.json`, the update directory's `current.json` and the target catalog's manifest. Verify the [server settings](PUBLIC_ONLINE.md#environment-settings) point to the intended update directory.
3. Start a copy of the previous client against staging. Confirm it can check for updates, update, restart and sign in. If the updater requires the full package, make that matching package available before switching over.
4. Wait for matches to finish. Switch the server and update catalog together, then verify an update and sign-in again. If either fails, restore the previous server and catalog together and provide the matching client package for users who already updated.

## Remote game service

Set `WEB_PVP_SSH_TARGET` in your shell to an SSH host alias or `user@host`. The target must allow the required `sudo systemctl` commands. The cloud launchers call [cloud-service.ps1](../scripts/cloud-service.ps1) and pass through the SSH exit code.

By default both actions address only `rf-pvp`. Leave the proxy running on hosts that serve multiple sites. If the proxy is stopped, starting the game alone will not make the public site reachable.

**Change for existing operators.** The cloud launchers previously started and stopped Nginx along with the game. To manage both on a dedicated host, use PowerShell from the repository root and choose the action you need.

| Action | Explicit command |
| --- | --- |
| Start the proxy and the game | `./scripts/cloud-service.ps1 -Action Start -IncludeNginx` |
| Stop the game and the proxy | `./scripts/cloud-service.ps1 -Action Stop -IncludeNginx` |

Stopping Nginx interrupts every site served by that service. The separate [cloud patch tool](../scripts/deploy-cloud-patch.py) still requires both units to be inactive for `--keep-stopped`. Only schedule that operation when a full proxy outage is intended.

## Prepared Windows server

The public launchers use [public-server.ps1](../scripts/public-server.ps1). Starting requires the prepared source and deployment directories, matching resources, existing accounts and a configured tunnel executable. To check the managed processes without starting them, run `./scripts/public-server.ps1 -Action Status`.

The stop launcher checks the deployment and saved process identities before stopping the managed server and tunnel. It preserves player accounts and preferences. Both public launchers accept `--no-pause` for automation. If the prepared release is out of date, refresh the release before starting it again.
