# Fit & Flow PWA

Fit & Flow is a responsive React + TypeScript Progressive Web App built with Vite. The public beta is hosted on GitHub Pages at <https://deena88776655-beep.github.io/FitAndFlow-PWA/>.

## Run locally

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

## Current public release: 1.2.0 beta

- Refreshed the home dashboard and Profile for iPhone, while keeping local activity and wellness records intact.
- Added the private admin dashboard. Supabase checks administrator permissions server-side for protected information and actions.
- Versioned service-worker updates wait for the user. “Update now” activates and reloads; “Maybe later” dismisses that release notice.
- Profile shows this release and its changelog.

## Account foundation in local development

Existing Supabase accounts can sign in to the beta; public registration and password recovery stay disabled. Copy `.env.example` to `.env.local` for local testing; the file is ignored by Git. Only the Supabase URL and publishable key belong in browser configuration. Never add a secret/service-role key to a `VITE_` variable or the frontend. Account deletion and feedback submissions remain disabled pending separate testing. Private wellness and workout records stay local and are not uploaded.

Feedback and account deletion code remain off. Registration and deletion flags are set to `false` in the production build; feedback submissions stay disabled until the Edge Function and its security checks are completed. The dashboard never reads local health records.

## On-device storage and safety

Profile preferences, step and water entries, plans, workout completion history, favorites and custom workouts are stored locally in the browser. The update worker only manages cache names prefixed `fit-flow-shell-`; it does not clear local storage or other origin caches. Account sign-in does not sync local records.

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
