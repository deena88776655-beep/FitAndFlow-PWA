# Account screen and hosted-auth verification

## Local preview

Run `npm run dev -- --host 0.0.0.0` from the project directory and open `http://localhost:5173/`. Keep the terminal open. Use the account actions on Welcome or Profile. Do not put a password, confirmation link, access token, or inbox screenshot into a support message.

## Supabase email templates

The bilingual, branded HTML is ready in `supabase/templates/confirm-signup.html` and `supabase/templates/reset-password.html`. In the Supabase dashboard, open **Authentication → Email Templates** and paste the corresponding file body into **Confirm signup** and **Reset Password**. Suggested subjects:

- Confirm signup: `Welcome to Fit & Flow — confirm your email`
- Reset password: `Reset your Fit & Flow password`

Both templates use Supabase's `{{ .ConfirmationURL }}` variable, and the app passes the project subpath as its redirect target. Leave email confirmation enabled. Save the templates and send another message only when you are ready to test; Supabase's built-in mail limit is low. The templates are local source files and are not applied to the hosted project automatically.

## Manual checks

1. In Light and Dark appearance and in English and Arabic, open Create account. Confirm password fields have working show/hide buttons, requirements text, a mismatch error, and a disabled/loading submit state while the request runs.
2. Register using an inbox you control. Verify the confirmation view identifies the destination email, offers resend, and enforces its visible 45-second cooldown. Confirm via the email, then sign in. Email confirmation must stay enabled.
3. Sign out and test Forgot password. Use the email link, enter a new password twice, then sign in with the new password. Do not share either password or any link/token.
4. Use two separately controlled, confirmed test accounts. Each should see and edit only its own display name. Through the authenticated Data API, verify the other profile returns no rows and cannot be updated, and that `user_id` is not selectable/updatable. Anonymous requests must not read profiles. Regular users must be denied both admin RPCs. Do not use SQL Editor as proof of client RLS; its privileged role bypasses RLS.
5. Check local step, water, workout and preference records before and after sign-in/out. They must remain on-device and unchanged.

## Deletion status

Account deletion remains disabled in the UI (`VITE_ACCOUNT_DELETION_ENABLED=false`). The Edge Function has not been deployed or exercised against a disposable account. Do not enable the UI flag until the function has been deployed with a server-side secret, its JWT/CORS behavior reviewed, and deletion has been tested with a disposable account while confirming another account and local records remain. This work has not deployed the website or any function.
