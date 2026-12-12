# MoneyWise — UpGradFinance Money Tracker

**IAIB 2026 · BUILD — Financial Literacy**

If a student spends ₹300 today, how much extra would they need to save each day for headphones? MoneyWise lets them try that purchase, compare the results and decide whether to record it.

This educational demo uses fictional data. It offers arithmetic examples only. It provides no financial advice. No login, backend, API key or analytics service is needed.

![Demo dashboard with the illustrated valley and headphones goal](docs/dashboard.png)

[Watch the 3D jar fill, empty and celebrate a ₹10,000 goal](docs/savings-jar.mp4)

## Run locally

Use Node.js 22.23.2 and npm 10.9.8, the versions used for testing. In the project folder run

```sh
npm ci
npm run build
npm run preview
```

Open the local URL Vite prints, normally [http://localhost:4173](http://localhost:4173). Keep the terminal open while using the app. For live editing, run `npm run dev` instead. Development and preview use different ports, so each has separate saved data.

The tracker starts empty. Choose **Take tour** for the optional guide or **Try demo** for a fictional ledger. Use **Help → Replay tour** to see it again. Keep real names, personal details and actual financial records out of the app.

For a phone preview on a home network using 192.168.x.x addresses, run `node tools/lan-preview.mjs` after building or double-click `Start MoneyWise LAN.cmd` on Windows. Open the printed address on the same network. The preview stops after 60 minutes or when you press Ctrl+C.

## Try the example

1. Use **Money in** to record ₹2,500 of pocket money. Add three money out entries of ₹450 for snacks, ₹300 for books and ₹250 for travel.
2. The overview should show ₹1,000 spent and a ₹1,500 balance. Snacks account for 45% of all spending. Choose a chart label to see the category amount.
3. Set a ₹2,000 headphones goal for ten days from today. The jar fills to 75%. The remaining ₹500 divided by ten days gives ₹50 per day.
4. In **What if**, try a ₹300 purchase. The projected ₹1,200 balance covers 60% of the target. That leaves ₹800, or ₹80 per day. Reset or leave the page to discard the preview.
5. **Record purchase** opens a prefilled expense form. Choose a category and press **Save entry** to change the ledger. Closing the form leaves the ledger untouched.
6. Open **History**, find an entry by category or note and change its amount. Return to Overview to check the new totals. Delete the entry, confirm, and refresh to verify persistence.

![Previewing a ₹300 purchase in demo mode](docs/what-if.png)

### Phone layouts

<img src="docs/mobile.png" width="312" alt="Overview on a 390 pixel phone with the goal above the category chart">
<img src="docs/history.png" width="256" alt="History on a 320 pixel phone with collapsible filters">

## Explore MoneyWise

Choose **Explore → Try demo** to practise with 52 fictional transactions across two months and a headphones goal. Return to **Explore** to open the four activities. Demo changes and rewards stay in memory. **Reset demo** restores the sample and **Exit demo** returns to your own tracker.

![Explore menu with all four activities](docs/explore.png)

- **Financial Time Machine** replays entries from oldest to newest. Drag the slider or change playback speed to inspect how each transaction changes the running balance. [See the replay](docs/view0.png)
- **Spending Detective** explains patterns in recorded expenses. Compare the latest seven calendar days with the previous seven, investigate repeated purchases and see how small expenses add up. [See the findings](docs/view1.png)
- **MoneyWise Missions** includes ten badges and a maths quiz based on your entries. Answer five distinct questions correctly for Quiz Whiz. Earned badges stay unlocked after edits. [See the missions](docs/view2.png)
- **MoneyWise Rewind** tells a monthly story in seven scenes. The opening balance carries forward from earlier months. Use the controls or arrow keys on the story, then download a summary PNG generated in your browser. [See Rewind](docs/view3.png)

<img src="docs/tour.png" width="256" alt="First step of the guided tour">
<img src="docs/explore-phone.png" width="256" alt="Explore on a narrow phone">

## How the project works

- **Explore.** `src/discover.ts` calculates timelines, findings, quizzes and rewards. `src/Explore.tsx` loads on demand. The separate `moneywise.explore.v1` profile stores badge dates, activity progress including previewed prices and the guide invitation preference. `src/Tour.tsx` positions the walkthrough.

- **State and storage.** `src/App.tsx` owns the current entries, one editable goal and the tour setting. `src/storage.ts` validates and saves them under `moneywise.v1` in localStorage. Browser profiles, ports and devices have separate data. Use one editing tab at a time. Clearing site data or ending a private session can erase entries. A visible warning reports storage failures.
- **Money.** `src/finance.ts` converts a rupee string into integer paise before arithmetic. For example, ₹1.15 becomes 115. Each amount needs one to nine whole digits and optionally one or two decimal places. A signed balance can go below zero. Chart shares use expenses alone. If two categories tie, the alphabetical first appears in the insight.
- **Dates.** Entries use real calendar dates through today. New goal deadlines are today or later. A rolling week includes today and six preceding dates. The app takes the local calendar date and calculates differences between date-only values to avoid clock changes.
- **Savings.** The full balance counts towards the target. Only the visual progress is limited to 0–100%. The gap equals the target less the balance, with a minimum of zero. Divide the gap by days remaining and round up to the next paise. Completed goals, due dates today and expired dates have separate messages.
- **Experience.** `Forms.tsx` validates edits. `History.tsx` sorts entries by transaction date and then creation order. Its filters leave dashboard totals unchanged. `Dashboard.tsx` displays the summaries and tour. `Donut.tsx` loads the chart when spending exists. `Illustrations.tsx` draws the target flag. Motion respects reduced-motion preferences.
- **Purchase preview.** `Simulator.tsx` holds a temporary price and runs the same goal calculation for the current and projected balances. It never writes to storage. The normal entry form handles the final transaction.

### How the glass jar works

`SavingsJar3D` receives the balance, target and exact goal percentage. For a ₹10,000 goal, a ₹4,990 balance produces 49.9%, or 99.8 of 200 visual coins. The top layer interpolates between whole coins. The rupee amount and percentage remain the precise reference, since a tiny change can be smaller than a pixel.

- The signed difference between the old and new balances controls the direction, batch size and amount label. Deposits tumble in and bounce. Expenses lift coins out. Even a one-paise change triggers feedback. Without a goal the jar fills against ₹5,000. This visual scale never creates a goal or triggers a celebration. At or above the target it stays full.
- Editing the goal adjusts the pile without showing a cash transaction. Reaching the target triggers a shimmer and sparkles. Loading a saved balance restores it quietly. Purchase previews use temporary values and never trigger the celebration.
- `src/jar/scene.ts` builds the rounded glass profile and an instanced gold coin mesh. Custom shaders refract the interior view, simulate studio reflections and shade the milled edges and raised ₹ marks. The scene loads on demand and stops drawing once settled. An SVG fallback covers unavailable WebGL 2, and reduced motion shows the final state immediately.
- Rapier simulated the resting pile offline. `npm run bake:coins` regenerates the checked-in transforms in `src/jar/pile.json` from a fixed seed. This step is optional. In the browser, timed trajectories and damped rebounds move the coins without running the physics engine.

## Verification

```sh
npm run check
```

The command runs strict TypeScript checks, builds the static site in `dist/`, runs Vitest and exercises the production preview in Playwright. Google Chrome must be installed. Alternatively install Chromium with `npx playwright install chromium` and set the environment variable `PW_CHROMIUM=1` before testing. Keep port 4173 available or use an existing preview of this build.

- `npm test` runs 14 unit and component tests for input parsing, dates, sorting, alert arithmetic, storage, keyboard controls, the simulator, fractional fill, coin geometry, trajectories, calendar boundaries, spending findings and badge rules.
- `npm run test:e2e` runs nine scenarios at each of 1366×850, 820×1080 and 320×640 in Chrome. The suite uses a fixed date and isolated fictional ledgers. It checks workflow results, console errors, horizontal overflow, automated accessibility rules, WebGL rendering, rapid changes, goal completion, reduced motion SVG fallback, demo isolation, replay, missions and PNG download. Browser emulation does not cover every physical device or assistive technology.
- `npm run format` applies Prettier to the source, tests and configuration.

## Requirements checklist

| Requirement | Local implementation |
| --- | --- |
| F1 Add an entry | Date, direction, category, positive rupee amount and optional note. Invalid submissions show field errors. |
| F2 Saved history | Newest first, persisted across refresh and reopening in the same browser. |
| F3 Edit and delete | Editable entries, confirmation before deletion and immediate recalculation. |
| F4 Filter or search | Note and category search, type, category, inclusive dates, rolling week and reset. |
| F5 Goal and dashboard | Income, expenses, balance, interactive category chart, dated goal, progress bar and jar. |
| F6 Smart alerts | Daily savings needed and leading expense share, including empty and overdue states. |
| Optional feature | A reversible what-if purchase preview with explicit save through the entry form. |

## AI, tools and third-party resources

OpenAI Codex provided substantial AI assistance with interpreting the brief, planning, UI design, generating the application, SVG illustrations, 3D jar, shaders and animation, building the tour, demo, Explore activities and PNG export, writing and running tests, debugging and preparing this README. The selected direction included React and TypeScript, an optional first-use guide and a purchase preview. No AI service runs in the app. The participant must review and understand the implementation, make their own contributions, and accurately disclose the assistance in the submission form.

- **Brief and rules** came from the provided IAIB 2026 MoneyWise problem statement and participation terms. The example transactions are fictional.
- **Runtime** uses React, React DOM, React Is, Motion for React, Recharts, Three.js with WebGL 2, Phosphor Icons for React, CSS, inline SVG and browser APIs including localStorage, Canvas and Intl.
- **Fonts** are Nunito and DM Sans, served locally through Fontsource Variable under the SIL Open Font License. OpenAI ImageGen generated the sprouting coin logo and paper-cut valley artwork. FFmpeg optimized both as local WebP files. The fallback jar uses SVG. Screenshots and the animation preview were captured in Chrome using Playwright. FFmpeg encoded the preview and FFprobe checked the file.
- **Development** used Node.js, npm, Vite, the React plugin for Vite, TypeScript and type definitions for React, React DOM, Three.js and Node, Rapier 3D Compat for offline coin placement, Prettier, Git and PowerShell. Python with python-docx and the Codex document, design, Three.js materials and animation guidance helped inspect the brief and plan the interface.
- **Testing** uses Vitest, jsdom, React Testing Library, user-event, jest-dom, Playwright Test, Google Chrome and axe-core for Playwright. The dependency versions are recorded in `package-lock.json`. Vite generates `dist/third-party-licenses.md` with bundled dependency notices.

## Competition handoff

The local build and automated tests cover the app. The following submission steps remain outside this local project.

- [ ] Confirm the Financial Literacy track on the IAIB platform by **13 December 2026, 11:59 PM IST** according to the supplied participation rules.
- [ ] Review, personalise and be able to demonstrate the work independently. Include complete tool and AI disclosures in the form.
- [ ] Publish the complete repository with its real development history, README and screenshots. Check that it contains no secrets or personal details.
- [ ] Host the production build without login. Check the public link in a private window and on a phone.
- [ ] Record a 2–3 minute English or Hindi explanation covering the problem, users, six features, implementation and one challenge. Use an unlisted YouTube video or a Google Drive link visible to anyone with the link.
- [ ] Submit all three accessible links through IAIB by **19 December 2026, 11:59 PM IST**. Respect the submission lock and keep the links accessible through the shortlist announcement, expected 27 December 2026, or longer if directed.
