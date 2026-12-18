# Private admin dashboard access

## How authorization works

The dashboard uses the existing Supabase sign-in session. It is not a second password form. On opening, it calls `public.admin_registered_user_count()`; the database function checks `private.is_admin()` against `private.admin_allowlist`. Each subsequent data read or write also passes through the table grants and row-level security. A display-name, email, frontend flag, or browser storage value cannot grant administrator rights.

The dashboard requests only:

- The server-calculated account count (including accounts still awaiting email confirmation).
- Chosen display names and registration timestamps, without user IDs or emails.
- Feedback ID, category, message, status and timestamps, without author IDs or emails.
- Announcement content and timestamps; the announcement table contains no account identifiers.

No wellness records, private health data, or workout history are queried. Empty sections display an explicit empty state; counts are fetched live and are not demo figures. Feedback submission is intentionally still disabled, so its empty state explains that no intake exists yet.

## Keep public registration disabled

The front end defaults `VITE_PUBLIC_REGISTRATION_ENABLED` to `false`, and `.env.example` documents the setting. This only hides the signup form; it is not a server-side block. In Supabase **Authentication → General configuration**, turn off **Allow new users to sign up**. Existing users can still sign in when this is disabled. Leave email confirmation enabled under the email provider settings. The current option is described in [Supabase Auth general configuration](https://supabase.com/docs/guides/auth/general-configuration).

## Assign your existing account

Only the project owner should do these steps, while signed in to the Supabase dashboard:

1. In **Authentication → Users**, locate your existing confirmed account and copy its **UID**. Do not copy its email into the SQL statement or a public file.
2. Open the Supabase **SQL Editor** and run the following, replacing the placeholder locally with that UID:

```sql
insert into private.admin_allowlist (user_id)
values ('PASTE-YOUR-ACCOUNT-UID-HERE'::uuid)
on conflict (user_id) do nothing;
```

3. Sign into the local Fit & Flow app with that account, open **Profile → Admin dashboard**, and confirm the dashboard reports server-verified access. The user count and display names should come from the live database.

The allowlist has forced RLS; browser clients cannot read or change it. Never put a service/secret key or database password in `.env.local`, the app, or GitHub.

## Verify regular-user denial before deployment

Use a second confirmed account that is not in the allowlist. Sign into the local app as that user and open **Profile → Admin dashboard**. It must show the access-required state and must not show a count, names, feedback, or announcements. Direct calls to the admin count/name RPCs and admin-only feedback/announcement writes must also be rejected by Supabase. Repeat while signed out: no admin data should load. Do not treat UI hiding as the security test; the server rejection is the check.

If no second account is available, do not temporarily enable public registration for this test. Arrange a separate test account through the project owner's controlled Supabase Auth workflow, or defer the negative test until the authentication email and registration policy are ready.

If administrator access must be removed, use the project owner's SQL Editor and the exact UID:

```sql
delete from private.admin_allowlist
where user_id = 'PASTE-THE-UID-HERE'::uuid;
```

## Release gate

This dashboard is local-only. Do not publish it until the admin and regular-account checks above pass through the real Supabase API, public registration remains disabled at both frontend and Auth settings, and the separately pending email delivery, account deletion and authentication security checks are complete. Do not enable account deletion by changing its frontend environment flag; first deploy and test its server function with a disposable account.
