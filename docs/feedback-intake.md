# Feedback intake — local and not deployed

## Data and privacy

The form sends a category, a free-text message, an optional explicit name-sharing choice, and a honeypot field. New inbox rows always have `author_id = null`. The chosen display name is stored only when `shareDisplayName` is true; with consent off, the server ignores any name value. The form does not attach an Auth email or local steps, water, mood, sleep, workout, plan, or other wellness record. People are asked to keep free text general; email-like text is rejected, but automated checks cannot identify every sensitive detail someone might type.

For spam protection, the Supabase Edge Function briefly processes the connection IP from the platform-provided `cf-connecting-ip` header and HMAC-SHA-256 hashes it with the server-only `FEEDBACK_RATE_LIMIT_SALT`. The database stores only that keyed hash and request timestamp, for at most 30 days. A daily Cron job removes hashes older than 29 days, so scheduled cleanup delay remains within that maximum. The raw IP is not sent to or stored in the feedback table or rate-limit table. Supabase infrastructure may separately process connection data in its service logs. The form discloses this before it is enabled.

## Server security

Public clients call the `submit-feedback` Edge Function. It must reserve rate-limit capacity in one committed database request before parsing or validating the payload, then call the feedback storage RPC in a separate request. This means malformed, honeypot, invalid-content, and rate-limited attempts cannot erase their reservation by requesting rollback on the public HTTP call. Both database RPCs are executable only by `service_role`; never put that key in the PWA, `.env` used by Vite, or GitHub.

Only the trusted Supabase-managed `cf-connecting-ip` header is used. The Edge Function fails closed if it is missing and does not fall back to `x-forwarded-for` or `x-real-ip`. Supabase documents the platform-provided `cf-connecting-ip` header for hosted API requests ([Supabase API query plans](https://supabase.com/docs/guides/api/query-plans)). Verify this for the actual deployed function by sending a test request with a forged header and confirming, in a controlled test, that the platform value is what the function receives before enabling submissions. For self-hosted infrastructure, the reverse proxy must overwrite that header.

Limits are 5 requests per hour and 15 per 24 hours per keyed IP. Supabase Cron deletes rate-limit hashes after 30 days. The feedback table has forced RLS, no direct insert grants, and only an admin read policy and admin status-update policy. A regular authenticated user's select sees no inbox rows; status updates are limited to the `status` column and filtered by `private.is_admin()`.

IP-based throttles and a honeypot reduce basic abuse; they do not stop distributed botnets. The dashboard never selects emails, user IDs, or health records from feedback.

## Staged setup — do not activate yet

1. Review and run `supabase/migrations/202612180001_feedback_intake.sql` in the intended Supabase SQL Editor. The transaction includes permission/policy checks and schedules the 30-day cleanup. If an assertion fails, the transaction rolls back.
2. Add `FEEDBACK_RATE_LIMIT_SALT` as a Supabase Edge Function secret, using a random value with at least 32 characters. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to the Edge Function runtime; never copy the service-role key into frontend configuration or source control.
3. Deploy `supabase/functions/submit-feedback` only when ready for controlled backend tests. It is configured with `verify_jwt = false` so guests can submit; it must remain server-side and use the allowlisted web origins in the source. The form feature flag remains false meanwhile.
4. Before enabling the frontend, test a malformed payload and an email-like message; confirm each consumes a reservation. Send six requests from one test IP and confirm the sixth is rate-limited. Send a deliberately forged `CF-Connecting-IP` header and confirm the platform-provided address is used. Check a normal anonymous submission, explicit name consent, and name-free submission.
5. Test with separate regular and administrator accounts: regular direct inbox selects return no rows and status updates affect no rows; admin can read the inbox and change status. Keep registration disabled and do not publish until those live tests pass.

`VITE_FEEDBACK_ENABLED=false` remains the default. Neither the migration nor Edge Function has been applied/deployed by this change.
