# SEVAGO MES — Worker execution prototype

Interactive local prototype based on the supplied one-page reference. Vietnamese UI, no sidebar, one active Bag at a time. The app fills the browser viewport; lists, Bag content and dialogs scroll internally.

**[Mở ứng dụng · Full view](https://longproduct.github.io/sevago-mes-worker/)**

The live demo is hosted on GitHub Pages. Its data and simulated hardware operations stay in your browser; no production MES is connected.

## Run

Open `index.html` directly, or run:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Then visit http://127.0.0.1:4173.

Use **Full view** in the top-right corner to enter browser fullscreen. The button becomes **Thu nhỏ** while fullscreen is active; click it again or press Esc to exit. In the embedded chat preview, the button opens the standalone browser app. Fullscreen availability depends on the browser and iframe permissions.

## Try the flow

1. The app opens on **Hôm nay**. Click the highlighted current Bag to open its workspace, then receive Bag 381746438 (IN), confirm 3 pieces and 12.500 g.
2. Start (ON), pause and resume. Optional: report an issue and select waiting for support.
3. In Requests, use the explicitly labeled simulated response to unblock a pending Bag. Resume separately.
4. Finish (OFF), declare good and NG quantities.
5. Tare, read the simulated scale, save the stable output and recovery values.
6. Confirm handoff (OUT). Open the next Bag; it does not start automatically.
7. Check Today: the handoff count and good quantity increase once. History never changes the active Bag.
8. Use Trial mode to simulate loss of connection or reset only this prototype's data.

The sample starts with 5 handed-off Bags / 42 good pieces and 3 assigned Bags still to process. Bag 381746439 is already received; Bag 381746440 still requires IN.

## Scope and assumptions

- Demo only. No production API, authentication, scanner driver, electronic scale or approval service is connected. Typed scans are supported. Google Fonts is optional; system font fallback is configured.
- State is stored under `sevago-mes-worker-demo-v1` in localStorage. If storage is unavailable, the UI clearly identifies session-only storage. Reset does not clear unrelated browser data.
- Fixed worker, station and sample WC. This example requires OUT before moving to the next Bag, output weighing after OFF, matching input counts/weight, and good + NG = received quantity. These are demonstrative rules, not a finalized BA specification.
- Weight balance is illustrative: IN + added material − output − recovered material. No loss tolerance is asserted.
- The Today view is one seeded demonstration shift. Calendar/shift reporting and cross-midnight attribution need production data and BA definitions.
- The response simulator is visibly separate from worker actions and grants no real approval authority.
- Production deployment, server persistence, hardware integration, access controls and actual technical drawings remain outside this prototype.

## Appearance

`styles.css` begins with the font and SEVAGO teal brand tokens, with green completion and amber waiting states. Light app UI; no app dark mode. Icons use inline SVG paths based on Lucide-style geometry.

The Today screen uses compact status filters instead of summary cards. The worker workspace shows a four-step process indicator: a gentle pulse and moving connector mark the current stage, stop during PAUSE/PENDING, and stop after OUT. This indicates workflow state, not a calculated completion percentage. The animation is disabled when the device requests reduced motion.

## Validation

Verified with Playwright: a complete three-Bag sequence, IN validation and rejection, pause/resume, blocking requests and simulated response, return/material requests, OFF quantity checks, stable weighing, OUT counters, persistence after reload, read-only history/scans, simulated disconnection and the finished queue. Viewport bounds and primary actions were checked at 375×812, 768×1024, 900×600, 1024×600, 1280×720 and 1440×900. Dialogs were checked at 375, 768 and 1024 px.

The self-contained chat preview was also exercised inside a sandbox without persistent storage or native form navigation. It uses explicit client-side form events and identifies session-only storage correctly. On narrow screens, the scanner deliberately moves to a second header row; scrolling stays inside the app.

The updated landing screen and animated process indicator were checked at 375, 768, 900, 1024 and 1280 px, including reduced-motion preferences. Table time cells deliberately stack the primary time above an ON/IN or good-quantity caption; these are separate metadata lines rather than squeezed text wraps.
