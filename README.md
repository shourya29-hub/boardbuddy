# BoardBuddy

A small, privacy-first study planner for secondary-school students (especially Classes 11 and 12). It helps students track exam dates, daily study topics, and progress without creating an account or sending study data to a server.

## Features

- Add, edit, and remove exam dates; upcoming exams show calendar-day countdowns.
- Track topics by subject, including completed and pending lists.
- See completion percentage and the next exam at a glance.
- Your planner lives in browser storage; JSON export/import makes backups portable.
- Responsive layout with no external fonts, analytics, or application dependencies.
- A service worker caches the app for offline use once loaded from HTTPS or localhost.

## Get started

Clone the repository or download its ZIP. Open `index.html` directly in a modern browser, or run the simple local server for the full offline experience:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit <http://127.0.0.1:8000/>. If the first visit is online, the service worker caches the app and you can revisit it offline. The file-open version may behave differently depending on browser storage policies.

Enter your own exam names and dates; no examination schedule is preloaded, so always use your school's official schedule. Add a subject and one topic for each chapter or exercise, then check it off when completed.

**Backups:** Export your planner occasionally. Import replaces your current planner after you confirm. Data does not sync across browsers or devices. Browser incognito mode or clearing site data can remove your planner. No cloud backend is implemented.

## Development

The app consists of plain HTML, CSS, and JavaScript. No installation step is necessary.

```sh
npm test
```

Tests use Node's built-in runner, with Node 18+ recommended. An optional Playwright integration test exercises exam creation/editing, the checklist, persistence, export/import, responsive layout, and offline loading:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser-smoke.js
```

Set `CHROMIUM_PATH` if you already have a compatible Chromium browser. The integration test requires a working browser executable. For a manual smoke test, add an exam and a topic, mark it complete, refresh, export a backup, and import it again.

## Contributing

Small, tested changes are welcome. Before opening a PR, run the tests and describe how to reproduce the behavior, especially if the change affects local storage or accessibility. Do not include real student records in fixture data.

## License

MIT — see LICENSE.
