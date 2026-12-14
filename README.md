<div align="center">
  <img src="public/sprout.webp" width="78" alt="">
  <h1>✦ &nbsp; 𝑴𝒐𝒏𝒆𝒚𝑾𝒊𝒔𝒆 &nbsp; ✦</h1>
  <p><strong>A pocket money and savings tracker for students</strong></p>
  <p>Track spending in rupees, set a goal and see what a purchase would change.</p>
  <p><a href="#try-it">Try it</a> &nbsp; · &nbsp; <a href="#gallery">Gallery</a> &nbsp; · &nbsp; <a href="#run-locally">Run locally</a> &nbsp; · &nbsp; <a href="#verification">Testing</a></p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/dashboard-dark.png">
    <img src="docs/dashboard.png" width="100%" alt="MoneyWise dashboard showing the savings jar, spending by category and headphones goal">
  </picture>
  <p><sub>IAIB 2026 &nbsp; ◆ &nbsp; Financial Literacy &nbsp; ◆ &nbsp; React · TypeScript · Three.js</sub></p>
</div>

## Try it

**What happens to a headphones goal if you spend ₹300 today?** Open **Demo → Try a purchase** and select **₹300**. The sample starts with ₹1,850 and a ₹3,600 goal due in 18 days.

| | Before | After the purchase |
| --- | ---: | ---: |
| Balance | ₹1,850 | ₹1,550 |
| Goal progress | 51.4% | 43.1% |
| Left to save | ₹1,750 | ₹2,050 |
| Daily savings needed | ₹97.23 | ₹113.89 |

The daily amount rises by **₹16.66**. Reset the preview to explore another price. To record the purchase, choose **Record purchase**, select a category and press **Save entry**.

## Gallery

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/what-if-dark.png">
  <img src="docs/what-if.png" width="100%" alt="Purchase simulator comparing the current balance and daily savings with a ₹300 preview">
</picture>

| Daylight | Moonlight | Quick entry |
| :---: | :---: | :---: |
| <img src="docs/mobile.png" width="270" alt="Light dashboard"> | <img src="docs/mobile-dark.png" width="270" alt="Dark dashboard"> | <img src="docs/repeat.png" width="270" alt="Repeat a recent expense"> |

[Watch the 3D savings jar](docs/savings-jar.mp4) · [Dark desktop](docs/dashboard-dark.png) · [Mobile preview](docs/preview-phone.png) · [Dark mobile preview](docs/preview-phone-dark.png)

## Everyday tracking

- **Money in and out.** Record a positive amount, date, category and optional note. Repeat a recent expense in an editable draft.
- **Spending by category.** Select a [category](docs/category.png) to see its share and open [filtered History](docs/history.png). Search notes, filter by date or type, edit mistakes and confirm deletions.
- **Savings goals.** Set a target amount and date. The jar fills against your balance. The dashboard recalculates the daily amount and largest spending category after each change.
- **Appearance.** Under [Help → Appearance](docs/appearance.png), choose System, Light or Dark. System follows the device. Help also includes a [five-step tour](docs/tour.png).

## Explore

Open [Explore on desktop](docs/explore.png) or [on a phone](docs/explore-phone.png) to practise with your current ledger.

| Activity | What you can do |
| --- | --- |
| [Financial Time Machine](docs/view0.png) | Replay transactions and inspect the running balance on a [timeline](docs/timeline-dark.png). |
| [Spending Detective](docs/view1.png) | Investigate repeated purchases and compare the latest seven days, including today, with the previous seven. |
| [Missions](docs/view2.png) | Earn ten badges and solve maths questions based on the entries. |
| [Monthly Rewind](docs/view3.png) | Review a month in seven scenes and download a themed PNG summary. |

## Data and privacy

MoneyWise is an educational app for **fictional data only**. It provides arithmetic examples and no financial advice. It runs without a login, backend, API keys or analytics.

A new visit opens **Demo** with 52 sample entries. Once **My tracker** contains an entry or goal, it opens first on the next visit. The top switch keeps the current page and clears temporary filters and purchase previews. **Reset demo** asks for confirmation and restores only the sample and its starting badges.

Both ledgers and their achievements are stored separately in localStorage. The appearance preference is shared. Data stays in the current browser profile and origin. Clearing site data or closing a private session can erase it. Use one editing tab at a time.

## Run locally

Tested with Node.js 22.23.2 and npm 10.9.8.

```sh
git clone https://github.com/Inferno-Aditya/MoneyWise.git
cd MoneyWise
npm ci
npm run dev
```

Open the address printed by Vite. For a production preview, run `npm run build` followed by `npm run preview`. Development and preview ports have separate browser storage.

For a phone on the same 192.168.x.x home network, build the app and run `node tools/lan-preview.mjs`. The preview stops after 60 minutes or when you press Ctrl+C.

## Engineering notes

- **Arithmetic** uses integer paise. The daily target divides the remaining gap by calendar days left and rounds up to the next paise. Completed, due-today and overdue goals have separate messages.
- **Rendering** uses an instanced Three.js coin mesh and custom glass shaders. The scene stops drawing when settled. An SVG fallback supports devices without WebGL 2. Reduced motion shows the final state immediately.
- **Storage** uses `moneywise.v1` and `moneywise.explore.v1` for My tracker, `moneywise.demo.v1` and `moneywise.demo.explore.v1` for Demo, and `moneywise.theme.v1` for appearance.

## Verification

Run `npm run check` for TypeScript checks, a production build, 19 unit and component tests, and 252 browser cases. Playwright runs 18 scenarios in both themes across seven viewport sizes, from 320 × 640 to 1920 × 1080.

Install Google Chrome or run `npx playwright install chromium` and set `PW_CHROMIUM=1`. Keep port 4173 available for the preview. Browser emulation complements testing on physical devices.

## AI, tools and third-party resources

OpenAI Codex provided substantial AI assistance with interpreting the brief, planning, UI design, generating the application, SVG illustrations, 3D jar, shaders and animation, building the tour, demo, Explore activities and PNG export, writing and running tests, debugging and preparing this README. Codex also assisted with market research, accessibility checks, mobile layouts, filtered History, repeat entries, the purchase comparison, five-step guide, adaptive themes and separate demo storage. No AI service runs in the app.

- **Brief and rules** came from the provided IAIB 2026 MoneyWise problem statement and participation terms. The example transactions are fictional.
- **Runtime** uses React, React DOM, React Is, Motion for React, Recharts, Three.js with WebGL 2, Phosphor Icons for React, CSS, inline SVG and browser APIs including localStorage, Canvas and Intl.
- **Product research** drew on public feature descriptions and reviews for [Monefy](https://play.google.com/store/apps/details?id=com.monefy.app.lite), [Money Manager](https://play.google.com/store/apps/details?id=com.realbyteapps.moneymanagerfree), [YNAB](https://support.ynab.com/en_us/spending-breakdown-H1H7YxmD0), [GoHenry](https://www.gohenry.com/uk/save), [FamApp](https://play.google.com/store/apps/details?id=com.fampay.in), [Greenlight](https://play.google.com/store/apps/details?id=me.greenlight), [Fortune City](https://play.google.com/store/apps/details?id=com.fourdesire.fortunecity) and [OK2Buy](https://apps.apple.com/us/app/ok2buy-can-i-afford-this/id6815854016). These references informed the design. The app runs independently of these services.
- **Fonts and artwork.** DM Sans is served locally through Fontsource Variable under the SIL Open Font License. The rupee glyph uses a local system font. OpenAI ImageGen generated the sprouting coin logo and daytime paper-cut valley. It also created the moonlit valley using the daytime illustration as a reference. FFmpeg optimised the images as local WebP files. The fallback jar uses SVG. Screenshots and the animation preview were captured in Chrome using Playwright. FFmpeg encoded the preview and FFprobe checked the file.
- **Development** used Node.js, npm, Vite, the React plugin for Vite, TypeScript and type definitions for React, React DOM, Three.js and Node, Rapier 3D Compat for offline coin placement, Prettier, Git and PowerShell. Python with python-docx and the Codex document, design, redesign, Three.js materials and animation review guidance helped inspect the brief and plan the interface.
- **Testing** uses Vitest, jsdom, React Testing Library, user-event, jest-dom, Playwright Test, Google Chrome and axe-core for Playwright. The dependency versions are recorded in `package-lock.json`. Vite generates `dist/third-party-licenses.md` with bundled dependency notices.
