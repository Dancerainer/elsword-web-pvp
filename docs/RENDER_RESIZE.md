# Arena drawing buffer resize regression

The HTML HUD survived isolated black frames because only the WebGL canvas lost its contents. In the old frame loop the quality controller sampled frame time **after** drawing. Crossing a scale threshold immediately called Babylon's `setHardwareScalingLevel`, which calls `resize` and changes the backing canvas dimensions. A size change discards the color that was about to be composited. A read immediately after drawing can therefore show a valid scene even when the window goes black.

The arena now samples automatic quality before drawing. Quality settings, layout observations and map changes only mark a pending resize. The next actual draw consumes the latest visible dimensions and draws synchronously in the same callback. Manual steps and the lobby background snapshot use the same path. The quality thresholds, pixel budgets, combat clock, input queue and HUD stay unchanged. No frame copies, readbacks, context flags or extra animation callbacks are needed in the game.

## Reproduce

Run `node --test tests/unit/render-quality.test.mjs tests/integration/battle-retirement-v52.test.mjs`. The maintenance suite also includes these tests.

For the optional [WebGL2 check](../tools/validation/render-resize-webgl.mjs), use an existing Playwright installation with Chromium. Set `WEB_PVP_PLAYWRIGHT` to the Playwright module file and `WEB_PVP_BROWSER` to the browser executable when they are outside the default installation. Run `node tools/validation/render-resize-webgl.mjs`. It bundles a small Babylon scene in memory and needs no game assets.

The negative control resizes a freshly drawn buffer in the same callback. The fixture reads a center pixel before and after the request and after the next draw. It exercises a downshift, recovery, a manual change and an actual resize notification. The input durations are synthetic quality samples. Use real play to measure frame time.

## Windows checks

Tested with Babylon 9.29.0 and AMD Radeon 780M via ANGLE D3D11. Results describe controlled tests of the web simulation. No game binaries, account data, captures or extracted assets are part of this change.

| Path | Before | After |
| --- | ---: | ---: |
| WebGL2 fixture, 5 fresh browsers and a second page in each, 4 transitions per page | 40/40 requests cleared RGB before composition | 0/40 |
| Electron 44.7.0, isolated release copy, Windows Graphics Capture without DevTools, 14 size changes | 10 black samples / 1,497 | 0 / 1,638 |
| Headless Edge 159, three complete RF vs LK recordings per version, raw JPEGs | 12 black samples / 15,064 | 0 / 15,300 |

The isolated desktop test kept the executable and window code, used a loopback login and ran practice with a temporary QA entry. A short controlled main-thread load triggered four automatic reductions. Ten manual mode switches followed. Both runs observed the same sequence of widths. Window capture can miss displayed frames. It cannot measure physical panel latency.

The match tests used seed 367381 on Wally's Castle Center in a separate frozen sparring build. Both temporary responses used the same input driver and timing instrumentation. Only the candidate included the arena resize change. One pair supplied controlled durations to the quality sampler. The other two used measured frame time. The scan covered intro through four seconds after the result, without filtering, replacing or synthesizing frames. A suspect frame had center luma below 12, over 62% dark pixels and upper HUD luma above 35 at 96 by 54. These thresholds apply only to offline inspection of this scene.

Active match render callbacks averaged 68.88 Hz before and 70.42 Hz after across these runs. P95 frame intervals were 20.40 ms and 20.80 ms. These samples include recording overhead and vary with load. The event and recorded motion traces matched, including three awakenings, thirteen skill starts and 253 simulation steps with a positive opponent world-stop timer. These tests do not establish timing or visual parity with the original game.
