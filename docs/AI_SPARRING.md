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

## Sparring behavior in 5.515

### Turning a screen stop into pressure

* **LK and GM against Raven.** A grounded Raven with an active Core can still parry a frontal attack during a screen stop. With room to clear him, either sword fighter can dash jump past his guard, including during his opening Z. From close range, turn during the descent and use jump Z from behind. On a longer crossing, brake early and jab on landing. The [Core tests](../tests/sparring/sword-sparring-weapon-cross.test.mjs) challenge these pickups with repeated Shadow Step and Mega Drill Break inputs. They also cover a separate trade where LK keeps the orb and uses Iron Body to jump across an incoming dash slash.
* **LK on a slope.** Against a low, rising dash jump, LK can use an immediate jump Z with a fast fall (82Z) to keep the target in reach of grounded Z and ZZ. The [slope test](../tests/sparring/lk-sparring-slope-freeze.test.mjs) repeats the catch in both directions while GM tries to respond.
* **RF at a platform edge.** When the target is too high, Raven can keep running until the descent puts both fighters over the same landing area. The [approach test](../tests/sparring/rf-sparring-shelf-approach.test.mjs) checks Awakening into 82X and a grounded follow-up. On connected slopes, a [running jump slash](../tests/sparring/rf-sparring-ramp-runner.test.mjs) can reach a frozen opponent before the stop ends.
* **GM against a high target.** When Raven is frozen overhead behind GM, turn on the ground first. Wait for the height difference to close before pressing Down and X. The time to the first grounded jab depends on where the target will fall. The [overhead tests](../tests/sparring/gm-sparring-frozen-overhead.test.mjs) include two skill responses and controls where GM stops.
* **RF chasing a frozen runner.** A dash off an upper platform can give Raven time to land Z below it. Check the path under the lip for intermediate floors. On a bend, measure the connected floor segments before committing to a dash jump. The [descending slash tests](../tests/sparring/rf-sparring-falling-slash.test.mjs) and [short chase tests](../tests/sparring/rf-sparring-short-chase.test.mjs) cover both approaches.
* **Leaving high ground.** If protection will end first and there is no safe runway behind, brake before jumping vertically. Against an opponent below with enough MP or an available Awakening, start evaluating the retreat earlier. The [bend tests](../tests/sparring/sword-sparring-bend-feint.test.mjs) also check that fresh armor still leads to an attack.
* **LK under pressure.** When GM is already rising into a launched LK, start preparing a break before jump X if the hit should supply the missing MP. A short release during the recovery from Critical Dive can bring the next payment closer to the threshold. The [break tests](../tests/sparring/lk-sparring-gm-break.test.mjs) check resource and timing limits.

### Trading during armor

* When two sword fighters have timed armor, they close the gap and challenge each other with dash commands, rising Z and short confirmed strings. On platforms, each fighter estimates where the other will be at contact. Against a retreating dash jump, the pursuer checks the connected runway and remaining armor on both sides. A matching jump can preserve speed until the two arcs meet. Brief protection from a single attack does not start a chase.
* The fighter whose armor expires first can break off while still protected. At close range, Sonic Blade can cover the exit if it can reach the opponent and leave enough MP for a Mana Break. The [armor duel tests](../tests/sparring/sword-sparring-armor-duel.test.mjs) cover a rooftop chase, two-way pressure across a curved lane, and a skill stop near expiry.
* **GM against Mega Drill Break.** A raised shelf behind GM can provide a landing when the lower floor ends. After a retreating dash jump, GM can brake on the shelf, hop toward Raven and return with jump Z as the drill ends. The [drill test](../tests/sparring/gm-sparring-drill-retreat.test.mjs) varies the distance from the edge and checks the return through grounded ZZ.
* **GM against LK.** A clear spring below the ledge can help GM escape the armored knight. From below the next step GM can tag the approach, dash jump onto the upper floor and fast-fall after the hit. Near the opposite edge GM checks the distance to the drop before choosing the fourth Z. The [shelf return test](../tests/sparring/gm-sparring-shelf-return.test.mjs) checks both transitions against repeated Roll and Iron Body inputs.
* **RF against GM.** A cornered RF can use wake-up protection to hop below a descending armored opponent, then change direction above a lower shelf. The [wake-up test](../tests/sparring/rf-sparring-standup-pass.test.mjs) includes a second catch after GM gets up.
* **LK against RF.** With healthy HP and enough MP, LK can release and press again before charge starts to move the payment closer to the break threshold. The [break timing tests](../tests/sparring/lk-sparring-return-window.test.mjs) use the geometry of an upper platform and the timing of Raven's approach after Shadow Step.

### Frozen targets and Vitality

* **RF turning during Awakening.** With the opponent on the shelf behind him, RF can turn before takeoff, wait for the lip to clear and land into Z, ZZ. On a longer, level approach he can spend the early part of the freeze running. LK in Vitality can start a Mana Break when RF commits to the jump slash. The [raised turn test](../tests/sparring/rf-sparring-raised-turn.test.mjs) varies the gap and the timing of Roll and Iron Body inputs.
* **RF against GM.** RF follows a frozen dash jump Z with normal attacks on landing. If GM activates Strong Iron Body during hitstun, RF breaks off and opens space. The [armor response test](../tests/sparring/rf-sparring-gm-freeze.test.mjs) checks both outcomes.
* **GM at a short wall.** After a confirmed ZZZ in Gale, GM can use X to reduce knockdown and restart with Z when there is too little room to chase. The [wall test](../tests/sparring/gm-sparring-chain-pressure.test.mjs) checks the transition against repeated defensive inputs.
* **LK above a rising GM.** LK can intercept the approach with dash X, drop after the launch and time jump X over the lower platform. The [Vitality entry test](../tests/sparring/lk-sparring-vitality-entry.test.mjs) checks the landing attack against both a normal approach and continued forward movement.

### Other approaches and recovery choices

* **RF after a Mana Break.** When LK pays for a break on a high platform and RF is at the wall below, RF checks Iron Body, Awakening, headroom and the next landing. If Iron Body is on cooldown, RF can reverse a dash jump onto an intermediate shelf, jump again and catch a descending LK with Z. A held Down speeds up the landing before Z, ZZ.
* **RF against an armored chase.** If Iron Body is ready, RF can cross underneath on a long clear floor. Short dash jumps use Up immediately after the downward input. After crossing, RF lets the jump rise to clear the low attack lane. With two suitable shelves at the far wall, RF can climb and reverse overhead while the armor runs down.
* **RF during a screen stop.** A low falling target and a runner on the next shelf need different jump timing. RF checks who caused the freeze and the floor beyond the catch before committing to dash jump Z. The follow-up uses normal attacks. These checks also apply to an Awakening that refills the core.
* **LK behind Mega Drill.** On a short platform, LK can take three short hops behind a drill that faces the opposite edge. LK presses Up immediately after Down, then turns back to catch the recovery with jump Z. The [drill test](../tests/sparring/lk-sparring-drill-hops.test.mjs) checks the landing cancels, resource use and which fighter scores the first clean hit.
* **LK defending Vitality.** If RF freezes a falling LK and commits to a rising dash jump Z from the same floor, LK can begin the break input before the first hit. The [airborne break test](../tests/sparring/lk-sparring-air-refill.test.mjs) varies the distance and the timing of the landing jab. Delaying the jab can raise the cost even when LK escapes on the same attack.
* **LK and GM after blue.** At low health LK can confirm a landing Z into a 15 MP Roll to complete Destruction, then turn for dash Z. GM can walk after Critical Dive and use ZZ, falling X and a landing jab across a ledge. The route needs an overlapping lower floor and room to continue.
* **RF under pressure.** RF can start a hold during the second hit of Critical Dive with a single break available. With high health and enough MP for two breaks, RF can also keep Z held when a rising GM crosses a falling slash. A delayed jab can increase the cost of this choice.

The [RF route tests](../tests/sparring/rf-sparring-reentry.test.mjs) cover same-floor and raised targets, continued inputs after a jump Z, a fresh controller on contact and deliberate stops. [LK](../tests/sparring/lk-sparring-red-roll.test.mjs) and [GM](../tests/sparring/gm-sparring-red-pressure.test.mjs) face repeated skill inputs during the red transition. The [dive](../tests/sparring/rf-sparring-dive-break.test.mjs) and [crossing](../tests/sparring/rf-sparring-falling-break.test.mjs) tests compare break timing. These are deterministic simulator cases. Other maps, approach angles and human input timings can change the outcome.

### Movement and neutral play

The directions below assume the fighter faces right. Reverse left and right when facing left.

* **Platforms.** A fighter can reverse a dash jump (`6684` or `4486`) to reach a high platform. The controller times the turn from vertical speed and checks the floor above. It can climb away from armor, strike on the rise during a screen stop, or sidestep on the upper platform while an opponent below has MP or an Awakening bead.
* **Closing distance.** On a clear lane the AI can use a short jump slash (`8Z2` or `82Z`) or a longer approach (`8664Z2` or `66846Z2`). A landing attack depends on actual contact. RF checks for a wall before carrying an opponent with `66ZX`. LK can use a dash push, a longer X string or Mortal Blow when the opponent is in reach and enough MP remains for a Mana Break.
* **Armor.** The AI compares remaining armor time and health before trading. Against expiring armor it can cover the last frames with a special or extend its own protection with an armored attack. If only the opponent has lasting armor, the AI looks for a retreat.
* **Way of the Sword.** LK and GM favor X attacks on eligible approaches to build Vitality or Gale. They can follow confirmed heavy hits with a low-cost cancel, protect a confirmed screen-stop pickup, and use X to conserve an active blue gauge. They consider Mana Break earlier while blue is active. When blue expires they allow a red cycle. In the current simulation an incoming hit can drain LK's active Vitality, while GM's active Gale does not lose points from that hit.

### Choosing a landing before spending more MP

In policy 5.508, RF checks the opponent's facing and the space on both platforms during Awakening.

* **Below a standing GM.** RF takes [one step before jumping](../tests/sparring/rf-sparring-frozen-rise.test.mjs), cuts on the way up and follows with a standing Z on the upper shelf. The route requires enough time before GM can use Strong Iron Body.
* **At a short ledge.** With a platform above both fighters, RF can [jump in place and turn in the air](../tests/sparring/rf-sparring-lip-rise.test.mjs) to meet a crossing target. Turning on the ground could walk RF off the edge. The follow-up checks the landing and the opponent's reaction.
* **Above a target facing away.** RF can [drop through the floor](../tests/sparring/rf-sparring-through-shelf.test.mjs) before the ledge and press down again with Z. The test moves the opponent in both directions and tries to escape on alternating frames. Stopping after the aerial cut gives the defender a chance to act.

LK and GM can [spend blue after a confirmed third Z](../tests/sparring/sword-sparring-blue-conversion.test.mjs) when MP is high. They check knockdown, the distance to the edge and the reserve for a Mana Break. Near a solid wall, LK can use [Armageddon Blade into ZZ, dash X and down jump X](../tests/sparring/lk-sparring-blade-reset.test.mjs) against RF before Vitality runs out. The jump X clears knockdown if RF stays in the string. A successful Mana Break ends the attempt.

When RF commits to a running jump slash during Awakening, a healthy LK can [hold Z before impact](../tests/sparring/lk-sparring-frozen-dash-break.test.mjs). This can make a break affordable on ZZXX, before the next falling jab. The trigger checks who caused the freeze, the direction of travel, available MP and the distance to contact.

RF can [start charging against a heavy attack](../tests/sparring/rf-sparring-heavy-break.test.mjs) or keep Z held if GM crosses overhead during a jump slash. The final MP cost depends on when the next strike lands. Against armor, RF can [move along a bend or reposition inside a wide portal](../tests/sparring/rf-sparring-standoff-step.test.mjs) during a pause. Under a closed shelf, RF can take a short step toward the wall during wake-up protection. On a straight high deck it keeps the existing V jump.

### Reading the opponent at a platform edge

* **RF against an airborne GM.** With enough screen stop left, RF can dash off level ground, jump toward a falling GM above the slope and press Z as they meet. The [descent test](../tests/sparring/rf-sparring-frozen-descent.test.mjs) checks the landing string and what happens if GM triggers Strong Iron Body. The counter can break the string after the first hit.
* **LK defending a platform.** A [standing Z](../tests/sparring/lk-sparring-high-jump-intercept.test.mjs) can meet RF rising through the floor as wake-up protection ends. Against a [falling Mega Drill Break](../tests/sparring/lk-sparring-falling-drill.test.mjs), LK can jump in place to keep the same floor, then attack as armor expires.
* **GM at the lip.** A [dash jump X or dash X](../tests/sparring/gm-sparring-lip-intercept.test.mjs) can start building Gale before RF crosses the edge. The launcher anticipates a turn. RF can make it miss by continuing away.
* **LK finishing a frozen RF.** At full knockdown near a drop, a jump slash can end the string. LK checks reach, protection, remaining Awakening time and the [tested noncritical damage](../tests/sparring/lk-sparring-frozen-air-finish.test.mjs) of the fixed builds before committing to a finishing skill.

RF can hold the Z already used in a jump clash or start charging as GM jumps after a launch during Gale. The [timing checks](../tests/sparring/rf-sparring-early-hold.test.mjs) vary the attacker's rhythm and compare the previous hold. LK and GM also measure travel along a [curved ramp](../tests/sparring/sword-sparring-bend-feint.test.mjs) when making a short retreat. On a narrow shelf above an armored pursuer, a short jump and quick descent can maintain the height advantage.

### Converting a height advantage

* **LK after Armor Break.** With high knockdown and a reachable platform ahead, LK can catch the slide with dash X, use a downward jump X and land a jab on the upper floor. The [carry test](../tests/sparring/lk-sparring-armor-lift.test.mjs) tracks the opponent through the climb and the drop back down while a fully funded RF tries to escape.
* **RF above a frozen opponent.** On a short ledge, RF can run off and attack during the fall. Where two platforms overlap, RF checks the landing area and releases Down between the drop and the falling slash. The [freeze tests](../tests/sparring/rf-sparring-falling-slash.test.mjs) cover a dashing LK and GM.
* **LK facing Raven's Core.** Against a grounded dash frozen by LK's own Awakening, LK can jump over Raven and turn for a standing Z. This needs enough time and clear floor behind Raven. The [guard tests](../tests/sparring/lk-sparring-frozen-core-cross.test.mjs) also check what happens when LK rolls into the guard.
* **Starting blue from above.** [LK](../tests/sparring/lk-sparring-blue-descent.test.mjs) can slow a steep descent over a quiet opponent, turn and open with a grounded X. [GM](../tests/sparring/gm-sparring-blue-descent.test.mjs) can use dash jump X on the way down, then standing X and Z. These decisions depend on the landing area and target movement. Neither changes the classes' loadouts or gauge mechanics.

### Building blue on a platform approach

LK and GM can turn a late jump Z into a landing X when climbing behind a stationary opponent. They check the height, floor, approach speed, facing and MP before pressing Down. A moving opponent or a jump can cancel the approach. An airborne target still uses the air catch. A pickup during an owned screen stop keeps its existing follow-up.

On a clean X, both switch to Z. LK can use ZZZ, dash X and a downward jump X. GM can reduce knockdown with ZZZX. GM remembers the confirmed heavy opener while the same defender remains in hit stun, even across a floor change. Later X attacks still require a fresh check of the lane and knockdown margin.

The [castle landing tests](../tests/sparring/sword-sparring-blue-landing.test.mjs) separate the first hit from full gauge activation. One challenge gives RF full MP after contact and repeatedly tries a skill. A paired control stops the attacker to verify that the same input can escape. A separate test leaves MP at normal values and follows the duel until a sword mode activates.

### Anticipating a guard or a break

* **LK at a platform lip** can use remaining Iron Body to wait for a rising Raven to clear the edge and then intercept with standing Z. The [rising guard test](../tests/sparring/lk-sparring-rising-guard-catch.test.mjs) checks the first strike, follow-ups and retained Awakening.
* **LK in a close enemy freeze** can prepare Mana Break on the way down when RF has the height and distance for a jump X pickup. The [charge test](../tests/sparring/lk-sparring-awakening-break.test.mjs) covers two heights, both directions, low HP and an abandoned pickup.
* **RF after the first air slash** checks whether GM has armed Strong Iron Body. Where a safe, connected slope exists, RF can withdraw before the landing jab would trigger retaliation. The [bait test](../tests/sparring/rf-sparring-guard-bait.test.mjs) compares that exit with the ordinary follow-up.
* **LK at a wall** can leave the standing string at ZZ, launch with dash X and steer away on the rise for a downward X. The [wall test](../tests/sparring/lk-sparring-wall-recovery.test.mjs) tries each RF skill slot after the second hit, including offsets and two input phases.

The sword opener now remembers the direction chosen when blue expires. A confirmed third Z can use a low-cost Roll or Rushing Sword on level ground with room for recovery. It retains one Mana Break and checks knockdown first. The [gauge tests](../tests/sparring/sword-flow.test.mjs) include controlled starts near the red threshold. Reaching this threshold from a fresh gauge during a complete match is a separate measure.

### Recovering a ledge catch and protecting Vitality

When an Awakening freezes LK on the next lower floor, RF checks the dash distance to the lip, the landing and the remaining freeze. With enough time, RF runs off the edge, presses `2Z` in the air and follows with a landing jab. The [ledge test](../tests/sparring/rf-sparring-ledge-stop.test.mjs) challenges both approaches with repeated Roll inputs and checks that Roll works when RF stops attacking.

With Vitality active, LK can reserve a full Mana Break and use Counter Attack as a reversing Shadow Step crosses his position. If Raven slides past without attacking, LK checks the retreat path before baiting the return. If struck instead, LK can release an empty hold and rearm it while Raven dashes back. The [break timing tests](../tests/sparring/lk-sparring-backslide.test.mjs) also compare two heavy swing pickups with uninterrupted holds, including health, gauge points and the exact hit that triggers the break.

On curved ground LK and GM can step along a connected line or jump in place near a short upper edge when an armored opponent is below. This decision is available only after a stationary wait. The [spacing tests](../tests/sparring/sword-sparring-bend-feint.test.mjs) check displaced starts and give active commands priority.

### Meeting across separate depth lanes

At Besma Lake the upper and lower paths overlap in the camera view. Their depth can differ enough that pressing Down leaves the fighter on the same floor. LK and GM track repeated failed inputs, follow connected ground to an edge with a landing and try a jumping Z against an approaching opponent.

RF projects the direction of an armored opponent onto the slope to find room to retreat. If the opponent stays high above an inaccessible lower lane, RF looks for an intermediate step at the end of the bend. A dash jump onto that step and another in the opposite direction can reach the upper lane without spending MP.

The [downhill](../tests/sparring/gm-sparring-lake-drop.test.mjs), [uphill](../tests/sparring/rf-sparring-lake-ascent.test.mjs) and [armored approach](../tests/sparring/rf-sparring-lake-move.test.mjs) scenarios check the authored floor connections and the resulting movement.

### Armor on slopes and pressure at a bend

When both knights have armor, a short slope between two ledges can still be a running lane. LK and GM check the floor links, remaining armor, HP and break reserve. A favorable trade can start with a single dash Z. On a close uphill exchange, GM can answer with short jabs and use Critical Dive against longer armor when enough MP remains for a break. At a disadvantage they can leave the edge if the lower deck provides a clear landing and room to run.

On an outside bend, a fighter can reverse a dash jump during the opponent's knockdown to reach a higher ledge. The controller checks the two endpoints in depth as well as height. When the opponent is already above, the AI can follow a connected lower curve into range before choosing an attack. See the [slope and bend scenarios](../tests/sparring/sparring-slope-contest.test.mjs).

At a downhill lip, RF can meet a close descending dash jump with an early `82Z`, land, and continue into `ZZXX`. Against a rising slope, GM can switch from the second dash jump Z to X to keep a grounded opponent standing for the next string. The [RF lip](../tests/sparring/rf-sparring-lip-catch.test.mjs) and [GM crest](../tests/sparring/gm-sparring-slope-confirm.test.mjs) tests check these timings against repeated escape inputs.

### Catching across a change of height

RF compares the remaining Awakening stop with the approach and attack startup. On a connected downhill lane, RF can dash into `66X` and follow with `ZZXX`. Against a rising dash jump over the crest, RF can use `668Z`, brake in the air and jab on landing. A confirmed hit ends the earlier defensive response so RF can save Mega Drill. If a platform separates the fighters, the downhill route is unavailable.

RF can turn for a jab when LK crosses a ledge during a stop, then follow the launch onto the lower floor. When a launch rises toward a higher platform, RF checks clearance and adjusts the dive. LK can use `ZZZ → 66X → 82X` near a drop to clear accumulated knockdown and continue below.

LK can cross above Raven's Core with a reverse dash jump and turn into the attack. GM can open with a single X against a frozen slash on a slope, or intercept a fall with dash X before switching to the Z string. These routes give the swords a chance to build their blue gauge without committing to a full spin. A defender with an available hit-stun escape can still interrupt a follow-up.

On a healthy, well-funded uphill defense against LK, RF can release and restart an early Mana Break hold before it starts charging. The timing leaves a margin for a faster follow-up.

The [slope](../tests/sparring/rf-sparring-ramp-catch.test.mjs), [lower wall](../tests/sparring/rf-sparring-lower-wall.test.mjs), [raised landing](../tests/sparring/rf-sparring-raised-landing.test.mjs), [LK ledge](../tests/sparring/lk-sparring-late-launch.test.mjs), [Vitality](../tests/sparring/lk-sparring-blue-return.test.mjs), [Gale](../tests/sparring/gm-sparring-blue-return.test.mjs) and [uphill Mana Break](../tests/sparring/rf-sparring-uphill-break.test.mjs) tests cover specific simulation cases.

### Short freezes, ledges and Mana Break

RF can summon Arc Enemy against a nearly vertical jump when Awakening is unavailable, the approach is clear and the cast leaves enough MP for a break and a follow-up. If the opponent is still frozen after the summon, RF can use a close downward spike or a dash jump slash followed by a standing jab. LK can also chase an airborne target when Armageddon Blade misses. The timing depends on the remaining freeze, height and landing lane.

LK and GM check the opponent's movement after the third jab near a drop. They can use a downward X to follow an opponent onto the next deck or switch to a jab if the opponent stops short. On defense, a fighter trapped below an armored opponent can drop to a longer lane or use wake-up protection to pass underneath. The AI checks the available run and landing before committing.

RF can start holding Mana Break before LK's third dash slash after seeing the first two hits. LK can anticipate an uphill Raven spike while Vitality is active. These reads depend on the incoming attack, health, MP and floor. A delayed next hit can still increase the final payment.

### Air catches and resource pressure

LK and GM can intercept a crossing jump with a heavy attack when the blades will meet at the same height. If LK's second air cut launches the opponent too high for a standing jab, he can dash jump after the falling target and use a downward Z over a connected slope. GM can strike on the rise against a dash at the lip of the next platform.

RF checks where a frozen target will land. Near a short ledge a vertical Z can keep a falling slash on the same deck. At a closed wall a higher fall can be caught with a timed downward X. After a confirmed landing jab, RF can keep building MP with ZZXX. On defense, LK can jump over an armored Drastic Charge on a short shelf. With room to cross and a safe landing, RF can jump over the same rush toward an inside platform.

After a grounded dash ZZ, GM can delay the next jab by up to eight ticks if the opponent already has a payable Mana Break and enough hit stun remains. Releasing the charge ends the extra wait. This choice depends on spacing, the current stagger, health, MP and floor geometry.

The [crossing tests](../tests/sparring/lk-gm-sword-openers.test.mjs) start at the team spawns and give the defender extra MP only after a real attack connects. Separate tests cover [frozen ledges and walls](../tests/sparring/rf-sparring-awaken-ledge.test.mjs), [Drastic Charge](../tests/sparring/sparring-charge-escape.test.mjs) and [Mana Break timing](../tests/sparring/gm-sparring-tempo.test.mjs).

### Interceptions and recovery on the roof

When RF and a sword fighter dash jump toward each other, RF estimates their separation at the first active frames of Z. A confirmed hit can lead to a second rising slash. RF can jab on landing or let the dash slow down while a higher target falls. The [air interception tests](../tests/sparring/rf-sparring-air-meet.test.mjs) cover both approaches. The earlier RF rush is still a fixed input challenge for LK and GM on the roof.

Against a dash frozen on a connected uphill ramp, RF can run in with `66X` and follow with normal attacks. The [ramp test](../tests/sparring/rf-sparring-uphill-stop.test.mjs) starts Roll attempts once the freeze begins. There is still a chance to move during Awakening startup. On a different layout in Wally's Castle Center, ZZXX can send LK toward a higher platform as RF loses footing. If the floors line up, RF drops to the step below, reverses a dash jump and presses Z on the way up. The landing jab requires actual contact.

RF can hold Z through a fast drop after Impact Smash. With enough HP and MP, RF can overlap X and release Z only after LK commits to a high jump above the next platform. The [two routes](../tests/sparring/rf-sparring-impact-hold.test.mjs) exercise the normal charge and payment rules. While Iron Body is on cooldown, a healthy LK with a full reserve can [brace for Weapon Crash](../tests/sparring/lk-sparring-core-break.test.mjs) when the Nasod Core guards a close jab. This can prevent another hit, although delayed attacks may increase the cost.

RF can use a retreating dash jump to reach an [outer shelf](../tests/sparring/rf-sparring-outer-shelf.test.mjs) while an armored GM starts Drastic Charge on the downhill approach. This route requires a connected ramp behind RF and room to land on the elevated platform ahead.

## Implementation and checks

The [opening tests](../tests/sparring/openers.test.mjs) include fights in which both controllers choose every input from their team spawns. The [platform](../tests/sparring/high-jump-route.test.mjs), [pressure](../tests/sparring/pressure.test.mjs) and [sword gauge](../tests/sparring/sword-flow.test.mjs) tests isolate movement and follow-ups against specific defenses. Two GM regressions use [recorded 5.495.1 setup inputs](../tests/sparring/gm-sparring-setup.mjs) to reach an armored landing and a frozen core crossing. The current controllers take over for the decisions under test. Those checks only cover the specified situations.

The [short freeze](../tests/sparring/sparring-short-stop.test.mjs) and [ledge](../tests/sparring/sword-sparring-step.test.mjs) tests let the opponent repeatedly try an escape on alternate frames. Controls stop the attack to verify that the escape is usable. The [Mana Break](../tests/sparring/mana-break-conversion.test.mjs) and [platform escape](../tests/sparring/platform-escape.test.mjs) tests check payments and movement against live attacks. Manual skill starts test the follow-up separately from the decision to cast.

The offline lobby loads the [controller entry point](../packages/combat-core/sparring.mjs) on demand. The [local match](../apps/web/pvp-practice.mjs) feeds both fighters' inputs to the same combat simulation. The AI reads the previous step's events, skill availability and map geometry. It can pursue, disengage, try to catch an airborne target, extend a combo and spend MP on Mana Break. These are simulated opponents. Their decisions do not establish original-client behavior.

Run `pnpm run test:maintenance` for lobby availability, class selection, swapping sides, recording and results. With the full runtime in `artifacts/` or `WEB_PVP_ASSET_ROOT`, run `pnpm run test:sparring` for the local match lifecycle and [map scenarios](../tests/sparring). The scenarios use simulation fixtures and include negative controls for specific input timings.
