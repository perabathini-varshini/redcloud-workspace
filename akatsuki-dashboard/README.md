# AKATSUKI — The Shinobi Dashboard

A personalized **Naruto Shippuden Akatsuki** Chrome New Tab Extension (Manifest V3) built with pure HTML5, CSS3, and Vanilla JavaScript—no external runtime frameworks, no login, and no paid API keys required.

---

## Features

- **Analog & Digital Clocks (`Asia/Kolkata`)**: Smooth continuous-sweep analog clock with Akatsuki dial detailing and an independent monospaced digital clock (`HH:MM:SS` in 12-hour or 24-hour format).
- **Integrated Persistent Countdown Timer**: Built directly into the clock card with an outer depleting circular countdown progress ring, exact completion time (including midnight date rollover), Pause/Resume/Reset controls, persistent background alarms via `chrome.alarms`, desktop completion notifications via `chrome.notifications`, and an optional synthesized alarm chime.
- **Non-Repeating Naruto Quotation Engine**: 68 curated short-to-medium quotations from *Naruto* and *Naruto Shippuden* across 16 characters, served by `background.js` using a serialized Fisher-Yates shuffled pool persisted in `chrome.storage.local` so quotes never repeat until the entire library completes a cycle—even when multiple tabs open simultaneously.
- **Multi-Engine Web Search**: Quick search bar supporting Google (default), Bing, DuckDuckGo, and YouTube with recent search suggestions.
- **Date & Day Display**: Displays the current `Asia/Kolkata` date in `Date Month Year, Day` format (e.g., `27 November 2026, Friday`).
- **Live Open-Meteo Weather (`BHEL, Hyderabad`)**: Current temperature, feels-like temperature, humidity, wind speed, day/night weather icons, and daily Sunrise & Sunset times in 12-hour AM/PM format, with 20-minute auto-refresh, coordinate caching, and offline cached fallback.
- **Mission Board (To-Do Tracker)**: Add, edit, complete/uncomplete, filter (All / Pending / Completed), delete, and clear completed tasks with a live progress bar.
- **Categorized Bookmark Manager**: Organize personal shortcuts across `STUDY`, `CODING`, `PRODUCTIVITY`, `ENTERTAINMENT`, and `SOCIAL` with add, edit, move-category, delete, and custom icon options.
- **Compact Settings Modal**: Customize weather location, temperature unit (`°C`/`°F`), clock format (12h/24h), default search engine, timer alarm sound, notification preference, background atmosphere intensity, and reset-to-default confirmation.

---

## Project Structure

```text
akatsuki-dashboard/
├── manifest.json
├── newtab.html
├── styles.css
├── app.js
├── background.js
├── quotes.js
├── assets/
│   ├── akatsuki-cloud.svg
│   ├── akatsuki-symbol.svg
│   ├── background-elements.svg
│   └── icons/
│       ├── icon-16.png
│       ├── icon-32.png
│       ├── icon-48.png
│       └── icon-128.png
└── README.md
```

---

## Installation Instructions (Google Chrome)

1. Download `akatsuki-dashboard.zip`.
2. Extract the ZIP archive on your computer.
3. Open `chrome://extensions` in Google Chrome.
4. Enable **Developer mode** using the toggle in the top-right corner.
5. Click **Load unpacked**.
6. Select the extracted `akatsuki-dashboard` folder that directly contains `manifest.json`.
7. Open a new Chrome tab to launch **AKATSUKI — The Shinobi Dashboard**.

---

## Important Notes

- **Background Timer & Notifications**: The extension uses Manifest V3 `chrome.alarms` and `chrome.notifications` inside `background.js` so timers continue running across tabs and even when the dashboard tab is closed. **Google Chrome itself must remain running** for background alarms and desktop notifications to fire; if Chrome is completely exited, the timer automatically reconciles when Chrome is reopened.
- **Browser Preview vs. Extension Mode**: When opened inside a standard web preview (where `chrome.storage` is not present), the dashboard automatically falls back to `localStorage` and shows a preview download button. Once installed as an unpacked Chrome extension, it uses `chrome.storage.local`, `chrome.alarms`, `chrome.notifications`, and hides all preview-only controls.
