# web pvp

web pvp is a browser-based reconstruction of arena combat from the North American 2016 Elsword client. The current roster covers twelve professions across Elsword, Raven, Elesis and Add. Players can practice locally and join online rooms. The combat runtime can also replay input without a browser.

## Host the full twelve-class game

Install Node.js 24 and pnpm 10. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm build
node apps/arena/start.mjs --client "/path/to/your/full-web-pvp-desktop-package"
```

The command reads the package's asset manifest and verifies each local asset before starting the server. It accepts the extracted desktop directory or its content directory. If prepared full assets are already in `artifacts/`, run `pnpm start`. You can also set `RF_ASSET_ROOT` to a prepared full asset tree. Startup checks availability of all twelve professions. The default listener is loopback; open the address printed by the server. Login accounts and settings are created on your own computer.

A source checkout alone currently lacks the 2016 graphics, animation, sound and native runtime binaries. Game assets and reference-code binaries are outside the project's MIT grant. The extracted KOM files alone cannot replace the native runtime. Complete source-only hosting remains pending a redistributable full input set.

## Offline practice

On a computer with the full local assets, choose **Offline practice** on the local login page or desktop update screen. The desktop shortcut also works with the network disconnected. Choose a class and costume, save a nickname, edit skill slots and keys, select a map and enter practice. Matchmaking controls are disabled. The offline host listens on loopback, creates no login account and keeps your practice preferences separate from online accounts. Use **Leave offline practice** to return.

## Source-only sample arena

For a two-player first-hit sample without external game inputs, run `node apps/arena/server.mjs`. [Import the castle roof and RF](docs/LOCAL_ARENA.md) describes that sample's optional asset import.

## Connect to your server

Open the deployed server's URL to play in a browser. The browser uses that origin for login, rooms and battle traffic. For the Windows desktop and portable clients, put `server-config.json` beside `web pvp.exe` or `Start-Client.bat`. Set the URL to your own server.

```json
{"serverUrl": "https://pvp.example.org"}
```

You can also set `WEB_PVP_SERVER_URL` before starting a packaged client. The same setting covers login, update checks and match traffic. See [server setup](docs/PUBLIC_ONLINE.md), the [desktop guide](docs/DESKTOP_CLIENT.md) and the [portable guide](docs/LOCAL_CLIENT.md).

## Develop and verify

The [project layout](docs/PROJECT_LAYOUT.md) lists the entry points. The [development plan](docs/DEVELOPMENT_PLAN.md) explains the evidence required for a fidelity claim. The [profession guide](docs/ADDING_PROFESSIONS.md) covers IDs, shared executors, display data and regression checks.

Current guides:

- [Source inputs and evidence](docs/SOURCES.md) and [native modules](docs/NATIVE_SOURCE_ROUTE.md)
- [Server setup](docs/PUBLIC_ONLINE.md), [online combat and peer transport](docs/ONLINE_NETWORK.md), and [network measurement](docs/NETWORK2016_MEASUREMENT.md)
- [Network protocol update](docs/NETWORK_PROTOCOL_UPDATE.md) covers compact movement and receipt formats, bandwidth measurements, recovery, and TURN credentials.
- [Desktop client](docs/DESKTOP_CLIENT.md) and [portable client](docs/LOCAL_CLIENT.md), including their player guides
- [PvP attributes](docs/PVP_ATTRIBUTES.md), [respawn resources](docs/PVP_RESOURCES.md), and [Lord Knight](docs/LORD_KNIGHT.md)
- [Minimal input and movement runtime](docs/MINIMAL_RUNTIME_EXPERIMENT.md)

```sh
pnpm run test:source
```

This command checks the tracked files and runs headless combat, English skill text, desktop, update, proxy and account-role tests using local fixtures. The file scan covers private inputs, credentials files, absolute home directories and untranslated player text. The broader `pnpm test` suite includes integration and source checks that read separately supplied game resources or reference evidence. Run those suites with their matching inputs. A successful web simulation establishes the behavior of this implementation. Original-client fidelity requires a separate target-client trace.

## License

Project-owned code is licensed under the [MIT License](LICENSE). Third-party components retain their own license notices. Game resources and reference inputs must be obtained separately under their applicable terms.
