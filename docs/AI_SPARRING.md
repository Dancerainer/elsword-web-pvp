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

## Sparring behavior in 5.496

The directions below assume the fighter faces right. Reverse left and right when facing left.

* **Platforms.** A fighter can reverse a dash jump (`6684` or `4486`) to reach a high platform. The controller times the turn from vertical speed and checks the floor above. It can climb away from armor, strike on the rise during a screen stop, or sidestep on the upper platform while an opponent below has MP or an Awakening bead.
* **Closing distance.** On a clear lane the AI can use a short jump slash (`8Z2` or `82Z`) or a longer approach (`8664Z2` or `66846Z2`). A landing attack depends on actual contact. RF checks for a wall before carrying an opponent with `66ZX`. LK can use a dash push, a longer X string or Mortal Blow when the opponent is in reach and enough MP remains for a Mana Break.
* **Armor.** The AI compares remaining armor time and health before trading. Against expiring armor it can cover the last frames with a special or extend its own protection with an armored attack. If only the opponent has lasting armor, the AI looks for a retreat.
* **Way of the Sword.** LK and GM favor X attacks on eligible approaches to build Vitality or Gale. They can follow confirmed heavy hits with a low-cost cancel, protect a confirmed screen-stop pickup, and use X to conserve an active blue gauge. They consider Mana Break earlier while blue is active. When blue expires they allow a red cycle. In the current simulation an incoming hit can drain LK's active Vitality, while GM's active Gale does not lose points from that hit.

## Implementation and checks

The [opening tests](../tests/sparring/openers.test.mjs) include fights in which both controllers choose every input from their team spawns. The [platform](../tests/sparring/high-jump-route.test.mjs), [pressure](../tests/sparring/pressure.test.mjs) and [sword gauge](../tests/sparring/sword-flow.test.mjs) tests isolate movement and follow-ups against specific defenses. Two GM regressions use [recorded 5.495.1 setup inputs](../tests/sparring/gm-sparring-setup.mjs) to reach an armored landing and a frozen core crossing. The current controllers take over for the decisions under test. Those checks only cover the specified situations.

The offline lobby loads the [controller entry point](../packages/combat-core/sparring.mjs) on demand. The [local match](../apps/web/pvp-practice.mjs) feeds both fighters' inputs to the same combat simulation. The AI reads the previous step's events, skill availability and map geometry. It can pursue, disengage, try to catch an airborne target, extend a combo and spend MP on Mana Break. These are simulated opponents. Their decisions do not establish original-client behavior.

Run `pnpm run test:maintenance` for lobby availability, class selection, swapping sides, recording and results. With the full runtime in `artifacts/` or `WEB_PVP_ASSET_ROOT`, run `pnpm run test:sparring` for the local match lifecycle and [map scenarios](../tests/sparring). The scenarios use simulation fixtures and include negative controls for specific input timings.
