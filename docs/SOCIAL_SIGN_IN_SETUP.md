# Social sign-in activation

Verified 13 December 2026. The restored Supabase project is `bgbkqxdsjnbsizwkslsr`; Google is now enabled and Apple remains disabled. Magic-link email remains available. Existing frontend handlers and availability-driven provider buttons support this without a new OAuth SDK.

## Google

Created **Silbo Sports — production web sign-in**, a Web application client in the existing **Silbo Sports** Cloud project `model-magnet-511106-f4`. The single authorized redirect is:

`https://bgbkqxdsjnbsizwkslsr.supabase.co/auth/v1/callback`

The authorized JavaScript origin is `https://silbosports.com`. The client secret was transferred directly into Supabase's masked provider field, without writing it to disk, clipboard or logs. Provider settings were saved and the public Auth configuration confirms Google availability. Consent branding uses the live home/privacy/terms pages; audience is In production and only openid, email and profile scopes are configured. No sensitive or restricted scopes were added.

The real hosted OAuth flow reaches Google's account chooser and personal passkey verification. The temporary test tab was closed to release its Windows authentication modal during other QA. Final callback, same-account identity linking and retained Fan access still need the owner's personal authentication. Do not bypass that check or claim full OAuth acceptance yet. Keep magic-link fallback and automatic verified-email linking; do not enable manual identity linking just for this test. Do not place credentials in frontend environment variables or Git.

[Official Supabase Google configuration](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## Apple

Verify the owner's existing Apple Developer membership before creating anything; do not purchase membership. Web activation needs Team ID, an App ID with Sign in with Apple, a Services ID, registered web domain and the exact Supabase callback above, plus an Apple signing key/secret held server-side. Configure the email relay's allowed sources for actual Silbo senders so Hide My Email users can receive account/alert mail. Confirm the actual sender from current production configuration rather than guessing.

Supabase documents six-month Apple secret rotation. Record the real expiry and set up an authorized reminder/rotation process only after a key exists. Keep the provider disabled until credentials and a real login are verified. No Apple Developer account or signing credential has been verified in this task.

[Official Supabase Apple configuration and rotation requirements](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple).
