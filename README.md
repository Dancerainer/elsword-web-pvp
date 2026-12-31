# web pvp

web pvp is a browser-based reconstruction of arena combat from the North American 2016 Elsword client. The current roster covers twelve professions across Elsword, Raven, Elesis and Add. Players can practice locally and join online rooms. The combat runtime can also replay input without a browser.

## Play AI Sparring in your browser

[Open the 1v1 practice lobby](https://dancerainer.github.io/elsword-web-pvp/) on a computer with a keyboard and WebGL 2. Choose Lord Knight (LK), Reckless Fist (RF) or Grand Master (GM), pick an AI opponent and select Wally’s Castle Rooftop or Wally’s Castle Center. The other nine portraits are disabled. Both fighters use their class costumes.

Choose **English**, **Korean**, **Simplified Chinese** or **Japanese** in the language menu at the top right. You can switch during a match without reloading. The browser remembers your choice when local storage is available. The [Windows desktop client](https://github.com/Dancerainer/elsword-web-pvp/releases/latest) has the same menu in its top bar, starting at the server selection screen.

The [class and map glossary](docs/I18N_NAMES.md) and [skill glossary](docs/I18N_SKILLS.md) explain which names we could verify with regional publishers. Skill summaries are project translations. Switch to English to review the original descriptions. Names entered by players, key codes and combat values stay unchanged.

Use **Skill setup** and **Key bindings** to customize your fighter. Preferences stay in this browser. The lobby starts loading the battle engine, selected fighters and arena in the background. Change either fighter or map to redirect the queue. You can start immediately or wait for **Battle resources ready**. The browser reuses verified files across matches when storage is available. If your browser requests reduced data usage, loading waits for you to start. Allow service workers and use a current browser. Gameplay runs locally without an account or a game server.

[Send feedback or report a bug](https://docs.google.com/forms/d/e/1FAIpQLSeEGxYqDK1gMJlkl_F1KJbBeBFEuHdgsMGzW2dlnx0l3YcGVw/viewform?hl=en) about AI sparring, a class or the game in general. Only the issue type is required. You can include a screenshot link and a contact email if you like.

[Privacy settings](https://dancerainer.github.io/elsword-web-pvp/#privacy) let you review optional Google Analytics 4 measurement on the demo. You can play without accepting analytics and withdraw permission at any time. See [player privacy, configuration and reports](docs/PAGES_ANALYTICS.md).

To build the static site, run `pnpm install --frozen-lockfile` and `pnpm run build:pages` with Node.js 24 and tar. This verifies the same published runtime as the desktop client. Serve `runtime/pages/` over HTTPS or localhost. The [Pages workflow](.github/workflows/pages.yml) publishes only that generated directory on relevant changes to main. The regular client retains the full roster and map pool.

The [preload profile](contracts/pages-preload-v11.json) records the files requested during three default mirror matches in the browser. Other skill assets and sounds remain available on demand. To refresh these grouping hints after a runtime change, run `node tools/measure-pages-preload.mjs <site-url>` with Chrome installed or `CHROME_PATH` set. Rebuild to apply them.

## Host the full twelve-class game

For local play, use `pnpm start` after the build. The four Windows launchers at the repository root manage existing deployments. See [Operations](docs/OPERATIONS.md) before running them, especially on a host that shares Nginx with other sites.

Use Node.js 24, pnpm 10 or 11 and `tar` on PATH. A fresh checkout needs internet access for dependencies and the first runtime download. Allow about 2 GB of free space for the runtime during installation.

```sh
git clone https://github.com/Dancerainer/elsword-web-pvp.git
cd elsword-web-pvp
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Open [the local server](http://127.0.0.1:4196/) in your browser. Choose **Offline practice** to play immediately. For online rooms, use the locally generated player credentials in `runtime/dev-player-account.json`. Keep the admin account, passwords and server settings private. The default listener accepts local connections only. See [server setup](docs/PUBLIC_ONLINE.md) to let other people connect.

The first start fetches the [v11 runtime](https://github.com/Dancerainer/elsword-web-pvp/releases/tag/runtime-v11-20261213) from GitHub Releases. It includes all twelve professions, converted assets and ten precompiled WebAssembly modules. No desktop installation, KOM extraction or native compiler is needed. The download is about 514 MB in 34 archives. The installer checks each SHA-256 and the extracted file tree against the [pinned inventory](apps/arena/runtime-release.json). Later starts verify the local cache without downloading it again. These game materials and reference-derived binaries are outside the project MIT license.

### Download options and troubleshooting

Server settings accept both `WEB_PVP_` and the legacy `RF_` prefix. When both are set for the same option, `WEB_PVP_` takes precedence. See [environment settings](docs/PUBLIC_ONLINE.md#environment-settings) for details.

- To prepare just the runtime, run `pnpm run runtime:install`. To retry an interrupted download, repeat the command. Completed archives are reused. If a cached installation is damaged, move its `assets` directory aside before retrying.
- If GitHub downloads are blocked on the server, copy the 34 release `.tar.gz` files into one folder. Set `WEB_PVP_RUNTIME_ARCHIVES` to that folder and run `pnpm run runtime:install`. Leave them compressed. The local installer performs the same checks.
- With a prepared asset tree, set `WEB_PVP_ASSET_ROOT` to the directory containing `native/` and `scene/`. An existing full `artifacts/` tree also takes precedence over automatic installation. Move old partial builds aside before switching to release assets.
- With a full Web PvP desktop package, run `node apps/arena/start.mjs --client "/path/to/desktop-package"` after the build. This checks the package manifest and skips the release download.
- For the ten modules alone, see [the native runtime guide](docs/NATIVE_SOURCE_ROUTE.md) and [the v11 ABI](docs/NATIVE_ABI.md).

## Offline practice

On a computer with the full local assets, choose **Offline practice** on the local login page or desktop update screen. The desktop shortcut also works with the network disconnected. Choose a class and costume, save a nickname, edit skill slots and keys, select a map and enter practice. Matchmaking controls are disabled. The offline host listens on loopback, creates no login account and keeps your practice preferences separate from online accounts. Use **Leave offline practice** to return.

For [AI sparring](docs/AI_SPARRING.md), choose Lord Knight, Reckless Fist or Grand Master. Set your skills, pick a practice map and an opponent, then select **AI Sparring · 1v1**. You can save a local JSON summary from the results screen.

## Source-only sample arena

For a two-player first-hit sample without external game inputs, run `node apps/arena/server.mjs`. [Import the castle roof and RF](docs/LOCAL_ARENA.md) describes that sample's optional asset import.

## Connect to your server

Open the deployed server's URL to play in a browser. The browser uses that origin for login, rooms and battle traffic. For the Windows desktop and portable clients, put `server-config.json` beside `web pvp.exe` or `Start-Client.bat`. Set the URL to your own server.

```json
{"serverUrl": "https://pvp.example.org"}
```

You can also set `WEB_PVP_SERVER_URL` before starting a packaged client. The same setting covers login, update checks and match traffic. See [server setup](docs/PUBLIC_ONLINE.md), the [desktop guide](docs/DESKTOP_CLIENT.md) and the [portable guide](docs/LOCAL_CLIENT.md).

## Develop and verify

See [Contributing](CONTRIBUTING.md) for the Windows and Linux checks, the offline fixture suite and additional tests with a prepared runtime.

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
