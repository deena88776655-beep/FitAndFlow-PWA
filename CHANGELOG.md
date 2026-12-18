# Changelog

## 1.2.0 — Safe beta refresh

- Refreshed the bilingual dashboard and profile while preserving local wellness records.
- Added the private admin dashboard, protected by server-side Supabase authorization checks.
- Kept public registration, password recovery, account deletion and feedback submissions disabled.
- Updated the service worker version so installed iPhone PWAs can detect the release.

## Backend work held for later

- Added a local-only admin dashboard backed by server-enforced admin RPCs and RLS for account counts, chosen names, feedback status management and announcements; roadmap entries are labeled planned.
- Added a consent-based bilingual feedback form and an Edge Function backed by service-only RPCs. Rate reservations commit before validation; feedback intake stays disabled by default and neither migration nor function has been deployed.
- Clarified the difference between the device-only preferred name and the optional account display name; added an explicit copy-and-save action without automatic syncing.
- Kept public signup hidden by default in the frontend; the Supabase Auth setting must also disable new sign-ups until email delivery and security checks are complete.
- Added optional bilingual Supabase sign-up, sign-in, email confirmation, password recovery and sign-out flows.
- Added optional account display names and a privacy explanation; private activity and wellness data remain local.
- Prepared owner-scoped profile access and a JWT-verified account deletion Edge Function. Deletion stays disabled until the function is deployed and security-tested.
- No public release was created. Authentication and cross-account RLS checks remain pending against live test accounts.

## 1.1.0 — Fit & Flow workout refinements

- Added creator-attributed YouTube sessions to the full built-in workout library, with standard-player embeds and direct source links.
- Refined workout cards, details, video layout and iPhone safe-area spacing.
- Moved language and Light/Dark controls to Profile settings.
- Added a Food & Nutrition coming-soon card.
- Added user-controlled PWA update detection, a bilingual update notice, version details and a profile changelog.
- Versioned service-worker caches while preserving browser local storage and other origin caches.
