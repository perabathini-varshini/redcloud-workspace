
<div align="center">

# RedCloud Workspace

### A Personalized Chrome New Tab Productivity Dashboard

A centralized workspace for time management, daily planning, weather updates, and quick access to your essentials.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white)
![Manifest](https://img.shields.io/badge/Manifest-V3-red)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow?logo=javascript)
![Status](https://img.shields.io/badge/Status-In%20Development-orange)

</div>

---

## Overview

**RedCloud Workspace** is a customized Chrome New Tab dashboard inspired by the visual identity of the Akatsuki organization from *Naruto Shippuden*. It transforms the default browser start page into a personalized productivity environment, bringing together essential everyday tools in one unified interface.

Featuring a minimal dark aesthetic with charcoal backgrounds, subtle crimson accents, and Akatsuki-inspired cloud elements, the dashboard combines distinctive visual styling with practical functionality.

The project focuses on creating a convenient browsing experience where users can manage their time, organize daily tasks, check weather conditions, access frequently visited websites, and stay focused without switching between multiple applications.

## Features

| Feature | Description |
|---|---|
| Analog Clock | Live analog clock with continuously moving hands. |
| Digital Clock | Real-time clock displaying hours, minutes, and seconds. |
| Countdown Timer | Customizable timer with start, pause, resume, reset, and completion notifications. |
| Dynamic Quotations | Rotating Naruto Shippuden character quotations with a non-repeating selection system. |
| Search Engine | Integrated search with multiple search engine options. |
| Date & Day | Automatically updated date and weekday display. |
| Weather Updates | Current weather information for BHEL, Hyderabad. |
| Sunrise & Sunset | Daily sunrise and sunset timings. |
| Mission Board | Interactive task tracker for managing daily activities. |
| Bookmark Manager | Categorized shortcuts for frequently accessed websites. |
| Customization | Personalized dashboard settings and display preferences. |

## Design & Interface

RedCloud Workspace follows a dark, minimal visual direction inspired by the Akatsuki aesthetic.

- Matte-black and charcoal backgrounds.
- Muted crimson accents.
- Subtle Akatsuki-inspired cloud motifs.
- Clean typography and structured layouts.
- Smooth, lightweight interface transitions.
- Responsive dashboard arrangement.

The design aims to maintain a balance between visual identity, readability, and everyday usability.

## Technology Stack

- **HTML5** – Dashboard structure and layout.
- **CSS3** – Styling, animations, and responsive design.
- **JavaScript** – Interactive components and application logic.
- **Chrome Extension Manifest V3** – Browser extension configuration.
- **Chrome Storage API** – Persistent local data storage.
- **Chrome Alarms API** – Timer scheduling.
- **Chrome Notifications API** – Timer completion notifications.
- **Open-Meteo API** – Weather and astronomical information.

## Installation

### Prerequisites

- Google Chrome
- Git (optional)

### Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/perabathini-varshini/redcloud-workspace.git
   ```

2. Navigate to the project directory:

   ```bash
   cd redcloud-workspace
   ```

3. Open Chrome and navigate to:

   ```text
   chrome://extensions
   ```

4. Enable **Developer mode**.

5. Click **Load unpacked**.

6. Select the project directory containing `manifest.json`.

7. Open a new tab to access RedCloud Workspace.

## Project Structure

```text
redcloud-workspace/
│
├── manifest.json
├── newtab.html
├── styles.css
├── app.js
├── background.js
├── quotes.js
│
├── assets/
│   ├── icons/
│   └── background/
│
└── README.md
```

*The structure above represents the intended extension organization; adjust it to match the actual repository files.*

## Project Objectives

- Create a personalized and visually distinctive browsing environment.
- Bring everyday productivity utilities into one centralized workspace.
- Simplify time management and daily task organization.
- Provide quick access to frequently used websites and information.
- Explore browser extension development and Chrome API integration.

## Future Enhancements

- Additional dashboard customization options.
- More productivity widgets and utilities.
- Enhanced bookmark organization.
- Expanded timer and alarm configurations.
- Additional clock and display preferences.
- Improved personalization options.

## License

This project is currently available for personal and educational use. A formal open-source license may be added in a future release.

---

<div align="center">

**RedCloud Workspace**

*Your browser. Your time. Your workspace.*

</div>
