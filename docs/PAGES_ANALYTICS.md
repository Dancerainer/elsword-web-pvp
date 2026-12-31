# AI Sparring on GitHub Pages

## Player privacy

You can play without analytics. The [Privacy menu](https://dancerainer.github.io/elsword-web-pvp/#privacy) shows whether this build has Google Analytics 4 (GA4) enabled. The desktop game, server and offline client do not load this integration.

When analytics is available, choose **Allow** to help measure how visitors find the demo, reach a fight and return. You can decline or close the prompt and keep playing. No Google tag, analytics requests or analytics cookies are needed to launch a match. The site remembers an explicit choice in local storage for up to 180 days. When browser storage is unavailable, the choice may last only for the current page.

With permission, the Google tag receives browser and device information, a limited traffic source, page views and the events below. Google uses the network IP address to [estimate approximate location](https://support.google.com/analytics/answer/16871531?hl=en). First-party analytics cookies identify a returning browser for up to 180 days. Counts can differ from the number of people playing. See [Google's privacy policy](https://policies.google.com/privacy).

The integration excludes player names, accounts, chat, typed text, key presses, feedback form contents, error messages, stack traces, URL queries and fragments. It sends no game identifier or advertising data. **Feedback** opens a separate Google Form. Only the click is counted here. Anything you choose to submit on that form is separate.

Use **Privacy → Turn off** to stop collection and clear the demo's analytics cookies. This also updates other open tabs when local storage is available. Turning off analytics does not remove data previously processed by Google. You can clear site data in your browser to reset the choice and local preferences.

## Operator setup

1. Use a dedicated [Web data stream](https://support.google.com/analytics/answer/9304153?hl=en) for `https://dancerainer.github.io/elsword-web-pvp/`. Keep [enhanced measurement](https://support.google.com/analytics/answer/9216061?hl=en), Google signals, user-provided data collection, cross-domain linking and advertising integrations off. Keep the tag dedicated to this destination. Review property access, retention and regional privacy settings.
2. Copy the stream's public G-… Measurement ID into the repository [Actions variables](https://github.com/Dancerainer/elsword-web-pvp/settings/variables/actions) as `GA4_MEASUREMENT_ID`. Never put API secrets or credentials in the variable. The value is visible in the published JavaScript.
3. Run [AI Sparring Pages](https://github.com/Dancerainer/elsword-web-pvp/actions/workflows/pages.yml) on main. Repeat after changing the variable. To turn off analytics site-wide, remove the variable and rebuild. Missing or malformed IDs disable collection. Live streams are restricted to the production site and project path.
4. In a clean browser, decline first and check for zero analytics traffic. Allow in Privacy, enter a match and check the GA4 Realtime report. Test withdrawal too. No events from before permission are replayed. A visitor who opts in while already in the lobby counts as having reached the lobby. A match already underway is excluded.

The integration uses [basic consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode) and [manual page views](https://developers.google.com/analytics/devguides/collection/ga4/views). An empty same-origin document hosts the tag after opt-in so automatic listeners are outside the game UI. The tag loads asynchronously at low priority. A bounded queue drops pending events after a 12-second startup timeout. The game never waits for a response. Blocking the tag and closing the page can lead to missing events.

## Events and reports

| Event | When counted | Parameters |
| --- | --- | --- |
| `page_view` | Analytics starts for the current document | Fixed site URL and page title, limited referrer |
| `lobby_ready` | First playable setup is available | None |
| `character_select` | A player or AI class actually changes | Match fields and `side` (player or opponent) |
| `map_select` | A different map is selected | Match fields |
| `match_requested` | Launch accepted by the lobby | Match fields |
| `game_loaded` | Combat view is ready, before the intro ends | Match fields |
| `match_start` | The fight begins after the intro | Match fields |
| `match_complete` | Victory, defeat or draw is announced | Match fields |
| `play_time` | A visible fighting interval ends on hide, exit or result | Match fields and `play_seconds` |
| `feedback_click` | Feedback link activated | None |
| `game_error` | First occurrence of a category during collection | `error_kind` (startup, match_load, battle, script or promise) |

The match fields are `class_id` and `opponent_id` (LK, RF or GM), and `map_id` (one of the two castle scene IDs). Register these fields, `side` and `error_kind` as event-scoped custom dimensions. Register `play_seconds` as a [custom metric](https://support.google.com/analytics/answer/14239619?hl=en) in seconds. Sum the metric for time played. One match can span several visible intervals. The clock excludes preload, intro, hidden tabs and the result screen. A visit interrupted before the entry module runs cannot report an error.

- **Traffic** — Use Views, Session source / medium, Country, Region and Device category. Known referrers map to public origins. Other external sites are grouped as other / referral. Missing referrers may appear as direct. For video links use [YouTube](https://dancerainer.github.io/elsword-web-pvp/?utm_source=youtube&utm_medium=video) or [Bilibili](https://dancerainer.github.io/elsword-web-pvp/?utm_source=bilibili&utm_medium=video). Only predefined source and medium labels are accepted.
- **Trial conversion** — Create a [closed funnel](https://support.google.com/analytics/answer/9327974?hl=en) in Explore with indirectly followed steps `page_view → lobby_ready → match_requested → game_loaded → match_start → match_complete`. Use a time window appropriate to a play session. Class and map changes are optional. Mark `match_start` and `match_complete` as key events if desired. Compare users who reach each step. For a match-level finish ratio, divide completed match events by starts over the same period.
- **Returns** — Use [Retention overview](https://support.google.com/analytics/answer/11004084?hl=en) and day 1 or day 7 cohorts. To study returning players specifically, use `match_start` as both the inclusion and return criterion in a cohort exploration. Browser changes, cookie deletion and consent withdrawal affect these measures. All reports cover consenting browsers only.

## Testing without a live stream

Run `node --test tests/unit/pages-analytics.test.mjs`. For the browser check, set `GA4_MEASUREMENT_ID=G-TEST123456` only for a local Pages build. Serve the output at the project path on loopback and run `node tools/check-pages-analytics.mjs http://127.0.0.1:48506/elsword-web-pvp/`. The test intercepts third-party requests and substitutes a local stub for the Google tag. It verifies consent, event ordering, early exit, cookie removal and play with analytics blocked. It does not verify ingestion by Google.
