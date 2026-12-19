# Homepage Source

This directory owns the homepage React tree and static HTML generation. It uses
`/assets/tara-home.css` plus the shared `/assets/tara-shell.css` and `/assets/tara-shell.js`.
It does not run the legacy full-site generator or rebuild the configurator/blog.

```sh
npm ci
npm test
npm run build
node ../scripts/prerender-shell.cjs
```

The build emits a content-hashed client entry and prerenders the same component
tree with React. Only the root contents, owned entry script, and stylesheet link
in `../index.html` are replaced. Run the shell step last, after all page builds,
to embed shared navigation into static HTML. Old assets remain for cached pages.

The browser hydrates that HTML rather than replacing a different fallback.
An inline module starts the client import after parsing without waiting for idle
or an interaction. The import does not hold the document load event open, which
prevents late native fragment navigation from interrupting an early reader.
Native section/planner/library links and FAQ details work without JavaScript.
The six stops in HomeWalk share a sticky viewport. Scrolling, the chapter
buttons and the seven-second idle timer use the same positions. The timer
only advances the pinned tour. It pauses for interaction, open dialogs and
hidden tabs, and stops at the last scene until replayed. Short screens and
reduced motion use only the buttons. Without scripting, the house and native
links remain visible.
The tablet and phone use compressed copies of offline demo screens; the
mini PC is an illustration, not a guaranteed hardware model.
Scene changes and the routine simulation are client-side only. Navigation runs
outside the React root. The interactive example never controls actual devices.

AppTour uses in-memory sample data. Home and Tara Life share the shopping
list. Keep the demo forms and controls inside the analytics exclusion.
The room group is simulated. Only an explicit play gesture loads a local
audio preview from /assets/audio/. Resetting the demo or reloading the page
discards the changes. Without scripting, the original screenshots are links.

Devices & scenes shares the Home light and thermostat values, and the
remote and Movie night scene use the same simulated TV. The two robot
routes are illustrative, each with a separate 30-second cycle. The solar
view uses one 800 x 1350 sheet (morning, noon, night) so changing the
selected time never waits for another image. The noon frame is the original
solar-800 photograph; the other two are generated lighting variations.
No equipment, locations, cameras or room layouts are read from real homes.

The private redesign is not live. Do not run the obsolete full-site generator.
Keep the two package links in sync with configurator-source/app/components/home-plan.ts.

The homepage dialog loads the 93.5-second 1080p tour only on demand. The
alternate 33-second lighting clip uses 00:05-00:21 and 01:12-01:29 of the
narrated Tara product recording. Serve each MP4 with byte ranges and its own
English WebVTT track from /assets/video/. The tour uses anonymized app
captures with sample data, local synthesized narration and an original score.
The lawn mower, solar, battery and camera sequence uses illustrative readings
and stock photos. Compatibility depends on the model and its Home Assistant integration.
The calendar suggestion and robot delivery are a future concept only.
The example route starts after the simulated approval and is a
fixed illustration and must not request real home, map or sensor data.
Use Tara in captions, display copy and speech, with the original voice's
default pronunciation. Keep the three illustrated robots at
equal scale and in order: 1X NEO, Figure 03, Tesla Optimus.
The lights, humidity and contact sensor widgets use offline sample states.
ProCare is a working label for a low-battery alert, not a service plan.
Keep local AI and routines distinct from internet-dependent cloud services.
Keep all raw captures, access details and the uncut recording private.
Photo credits are in assets/images/real/README.md.

Daily article jobs must not build or edit this directory or the homepage. Verify
desktop/mobile, JavaScript-disabled and delayed-hydration states, hash navigation,
menu controls, FAQ, pricing alignment, and one click event per interaction
before publishing. Test contexts must block analytics and real inquiry delivery.

Run `node ../scripts/check-redesign.mjs http://127.0.0.1:PORT` on the private
preview. Set PLAYWRIGHT_MODULE to the path of Playwright's index.mjs and
CHROME_PATH to a Chrome executable if not using the default browser install.
Older homepage browser tests reference the previous markup and are not valid
release tests until their selectors are updated.
Compare the same served origin and compression conditions; the Python preview
server does not compress CSS/JS like production does.
