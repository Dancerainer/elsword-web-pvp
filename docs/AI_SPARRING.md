# Offline AI sparring

Open **Offline practice** on the local login page or desktop update screen. The local client needs the full game assets. No account or matchmaking connection is required.

## Start a duel

1. Choose **Lord Knight (LK)**, **Reckless Fist (RF)** or **Grand Master (GM)** on the left. Use **Skill setup** to equip your own skills, especially on a new offline profile.
2. Choose a **Practice map** and a **Sparring opponent**. You can play a mirror match or select a different class for the AI.
3. Select **AI Sparring · 1v1**. Both fighters start at the map's team spawns. The first knockout wins. At five minutes the standard duel rules compare remaining health.
4. Select **Return to lobby** to change the matchup. **Leave offline practice** exits the offline session.

Each class has its own eight-slot AI loadout. Changing your skills leaves the opponent's skills alone. The other nine player classes remain available in **Free practice** and **2v2 Practice**.

With session storage available, starting the same matchup on the same map and build in the same tab a second time exchanges sides and reuses the first seed. A third start begins a fresh pair. Leaving during loading does not consume the second start.

## Review a fight

On the results screen, **Save sparring result** downloads a JSON file. It includes the build and AI policy, seed, map identifiers, teams, skills, ending HP, elapsed fight time and outcome. When recording succeeds, the file also includes the player's combat actions at 60 Hz, represented as changes from the preceding frame. If recording is unavailable, the summary is still usable without a trace.

The game does not upload the file or add a match to online history. The export omits account names, nicknames and physical key bindings. Review the input trace before sharing it. A trace describes one build and set of resources. Different AI revisions can make different decisions.

## Implementation and checks

Policy 5.495.1 adds a landing correction to the 5.495 preview. When chasing a stationary opponent on a higher platform, LK and GM can jump before steering off a short intermediate ledge. This matters on both sides of Wally's Castle Roof.

Earlier timing fixtures for an LK Mana Break and RF aerial pickups can miss their setup in both the preview and the offline integration. GM and LK also do not always reverse their jumps as expected after an opponent gets up. The focused checks below cover individual situations and do not imply that every historical input trace still passes.

The offline lobby loads the [controller entry point](../packages/combat-core/sparring.mjs) on demand. The [local match](../apps/web/pvp-practice.mjs) feeds both fighters' inputs to the same combat simulation. The AI reads the previous step's events, skill availability and map geometry. It can pursue, disengage, try to catch an airborne target, extend a combo and spend MP on Mana Break. These are simulated opponents. Their decisions do not establish original-client behavior.

Run `pnpm run test:maintenance` for lobby availability, class selection, swapping sides, recording and results. With the full runtime in `artifacts/` or `WEB_PVP_ASSET_ROOT`, run `pnpm run test:sparring` for the local match lifecycle and [map scenarios](../tests/sparring). The scenarios use simulation fixtures and include negative controls for specific input timings.
