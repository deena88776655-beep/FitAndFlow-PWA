# Fit & Flow PWA

Fit & Flow is a responsive React + TypeScript Progressive Web App built with Vite. The current foundation and Phase 3 workout system keep preferences, plans, progress and custom workouts on the device in browser local storage.

## Run locally

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Use the LAN address printed by Vite on an iPhone connected to the same Wi-Fi. If the phone cannot connect, check for a guest network, VPN, router client isolation and a Windows Firewall prompt for Node on the Private network. Keep the firewall enabled; do not add a broad inbound rule.

## iPhone installation

After the site is deployed over HTTPS, open it in Safari, use Share, then Add to Home Screen. The web manifest requests standalone display and supplies app icons. iOS controls installation. The local LAN HTTP preview is not a complete test of service workers or installation.

## Features in this phase

- First-run onboarding asks for a preferred name, language, Light/Dark mode, goals, movement preferences and experience. Reminder choices are optional and can be skipped.
- Profile edits the saved name and can restart onboarding without clearing wellness, plan or workout history.
- Home uses local-time personalized greetings, mixed pastel wellness cards, manual steps, water logging with units and undo, and a clearly marked future garden area.
- Explore has eight movement categories, search, duration/experience/equipment/language filters, saved workouts, custom workout creation and detail pages.
- Built-in sessions include bilingual original movement notes, timer controls and optional browser voice/sound cues. A couple of sessions link to the creators' original YouTube videos and embed them when the creator permits it.
- The planner, progress history and Profile remain available through a touch-friendly bottom navigation.
- Arabic uses conversational Saudi phrasing and right-to-left layout. The exact approved developer credit appears on Welcome and Profile/About.
- Workout records and preferences stay in browser local storage; there is no account or backend.

## Limitations

YouTube embeds require an internet connection, can be restricted by the creator or YouTube, and are not cached for offline playback. Only the original Fit & Flow text instructions are available offline after the site shell has been cached.

A regular PWA cannot access HealthKit directly, provide an Apple Watch companion, native widgets, Siri/App Intents, or guaranteed background workout tracking. A future user-triggered Apple Shortcut may read Health totals with permission and pass a summary to the web app, but no Shortcut or Health import is implemented. Manual step entry is available. iPhone Web Push requires a Home Screen installation, HTTPS, permission and push infrastructure; scheduled reminders are not implemented. Browser voice and audio support varies by device.

## GitHub Pages preparation

The public beta repository is `https://github.com/deena88776655-beep/FitAndFlow-PWA`. The Vite build uses relative asset URLs, and the workflow at `.github/workflows/deploy.yml` publishes the `dist/` folder on every push to `main`. The manifest and service worker use relative paths for repository subpaths. In GitHub repository Settings, set Pages to build and deploy with GitHub Actions; GitHub Pages on GitHub Free requires a public repository.

## Build

```sh
npm run build
npm run preview
```
