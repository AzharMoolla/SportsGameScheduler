# Social sign-in activation

Verified 13 December 2026. The restored Supabase project is `bgbkqxdsjnbsizwkslsr`; Google and Apple public Auth flags are false. Magic-link email is enabled and has already been exercised. Frontend handlers and availability-driven provider buttons are implemented; there is no need to add an OAuth SDK or show non-working buttons.

## Google

Use the existing **Silbo Sports** Google Cloud project `model-magnet-511106-f4`, preserving other products' projects. Its Clients page showed no OAuth clients. Prepared a Web application client named **Silbo Sports — production web sign-in** with the single authorized redirect:

`https://bgbkqxdsjnbsizwkslsr.supabase.co/auth/v1/callback`

Supabase's hosted redirect flow does not require an additional browser SDK or JavaScript origins. Credential creation and private transfer into the correct Supabase Google provider settings await owner confirmation. Do not put client secrets in frontend environment variables, Git, chat, screenshots or logs. Inspect consent branding/audience, production domain/policy links and minimal identity scopes before enabling. Verify public provider settings, real consent/callback, existing-account linking and retained follows/subscription access. Retain email fallback and verify cancellation/error handling.

[Official Supabase Google configuration](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## Apple

Verify the owner's existing Apple Developer membership before creating anything; do not purchase membership. Web activation needs Team ID, an App ID with Sign in with Apple, a Services ID, registered web domain and the exact Supabase callback above, plus an Apple signing key/secret held server-side. Configure the email relay's allowed sources for actual Silbo senders so Hide My Email users can receive account/alert mail. Confirm the actual sender from current production configuration rather than guessing.

Supabase documents six-month Apple secret rotation. Record the real expiry and set up an authorized reminder/rotation process only after a key exists. Keep the provider disabled until credentials and a real login are verified. No Apple Developer account or signing credential has been verified in this task.

[Official Supabase Apple configuration and rotation requirements](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple).
