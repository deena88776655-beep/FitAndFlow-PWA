# Fit & Flow PWA

Fit & Flow is a responsive React + TypeScript Progressive Web App built with Vite. The public beta is hosted on GitHub Pages at <https://deena88776655-beep.github.io/FitAndFlow-PWA/>.

## Run locally

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

## Current release: 1.1.0

- Every built-in workout has a creator-attributed YouTube video, a responsive player and a direct link to the original. YouTube may restrict individual embeds; its videos need internet and are not available offline.
- Workout artwork and detail layouts have been refreshed, with extra spacing for iPhone safe areas.
- Language and Light/Dark appearance controls are in Profile settings.
- A Food & Nutrition preview card introduces future meal journaling and recipe ideas.
- Versioned service-worker updates wait for the user. “Update now” activates and reloads; “Maybe later” dismisses that release notice. Local wellness, plan, workout, language and theme records stay in local storage under the existing key.
- Profile shows the current version and a short changelog.

## On-device storage and safety

Profile preferences, step and water entries, plans, workout completion history, favorites and custom workouts are stored locally in the browser. The update worker only manages cache names prefixed `fit-flow-shell-`; it does not clear local storage or other origin caches. There is no account or backend.

## Limitations

YouTube controls playback and each creator can disable embedding. The app always offers a link to the original video. No YouTube video is downloaded or cached. Written Fit & Flow movement notes can be cached for offline access.

A PWA cannot directly access HealthKit, Apple Watch data, native widgets, Siri/App Intents, or guaranteed background tracking. An optional user-triggered Apple Shortcut could be considered separately. iPhone Web Push needs a Home Screen installation, HTTPS, permission and push infrastructure; scheduled reminders are not implemented.

## Deploy

`.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages on each push to `main`. Keep `base: './'` in Vite for repository-subpath assets. Do not commit local backups, browser data or secrets.

## Build

```sh
npm run build
npm run preview
```
