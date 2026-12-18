# Fit & Flow backend foundation

The PWA remains usable as a guest. Steps, water, mood, sleep, food, plans, workout history, preferences, and other personal wellness records remain in the browser's existing local storage. Sign-in does not migrate or sync them.

## Account data

Supabase Auth stores the email address needed for sign-in, email verification, and password recovery. The app stores an optional display name in `public.profiles`; the Auth provider may retain the same display name in user metadata so it can be copied into the profile after email confirmation. Supabase also processes technical authentication and session data. The app does not send wellness or workout history to Supabase.

## Browser configuration

The ignored `.env.local` file holds only the project URL and publishable key. `src/lib/supabase.ts` rejects keys that are not `sb_publishable_`. Publishable keys are public in a PWA build; database grants and RLS must protect data. Never put an `sb_secret_` key, legacy service-role key, database password, or user token in a `VITE_` variable, source file, GitHub Pages build, or repository.

## Profile access

The applied migration `supabase/migrations/202612170001_backend_foundation.sql` creates a profile on Auth user creation. Authenticated users may select only the non-ID profile columns and RLS restricts results to `auth.uid()`. They may update only `display_name`; they cannot select or update `user_id`. The account UI uses the row policy without an ID filter. No admin privileges are assigned automatically.

## Administrator preparation

The migration's admin allowlist stays empty. When an admin is deliberately authorized in a later phase, first create and confirm that person's account, then have the project owner insert that exact Auth user UUID into `private.admin_allowlist` from the Supabase SQL Editor. Never grant admin based on user-editable metadata, an email supplied by the browser, or a frontend setting. No admin user was added for this account work.

## Account deletion function

`supabase/functions/delete-account/index.ts` is the only account-deletion path. It validates the supplied access token against Auth, derives the ID from that verified user, and deletes only that Auth user with the server-only secret key. It never trusts a user ID from the request body. The secret is read from Supabase's server-side `SUPABASE_SECRET_KEYS` default entry; it is never added to this repository or frontend. `supabase/config.toml` keeps gateway JWT validation enabled. The function is prepared but is not deployed yet.

## Before enabling hosted sign-in

In Supabase **Authentication → URL Configuration**, set the Site URL to `https://deena88776655-beep.github.io/FitAndFlow-PWA/` and add that exact URL plus `http://localhost:5173/` to allowed redirect URLs. The app uses the current project subpath as the email confirmation and password reset redirect.

In **Authentication → Providers → Email**, keep email/password and email confirmation enabled. The built-in email service on Supabase currently sends only to addresses belonging to project organization members and allows two emails per hour across the project. This makes it suitable for low-volume owner testing, not arbitrary public signups. Do not disable confirmation to work around that restriction. A custom SMTP sender can be a later free-tier decision, after checking its present limits and data terms.

## Required security checks before deployment

1. Test with two separately controlled, confirmed test accounts. Do not share passwords or inbox credentials.
2. Each account must read and edit its own chosen display name only. Try selecting/updating the other account's row and verify it cannot be read or changed. Also verify the `user_id` column cannot be selected or updated through the Data API.
3. Verify anonymous users cannot read profiles; both users are denied the admin-only RPCs; normal profile edits do not expose Auth emails or wellness records.
4. Verify sign-up confirmation and reset links return to the app. Change the password, sign out locally, and sign in again.
5. Only after those pass, deploy the deletion function and test it with a disposable account; verify the other account remains and local wellness data stays unchanged.
6. Confirm repository/status and built assets contain no `.env.local`, tokens, test inbox data, or private records before any Pages deployment.

The app is not ready for release until these live tests pass. The PWA and Edge Function have not been deployed from this change.
