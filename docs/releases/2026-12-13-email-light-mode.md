# Email light appearance and Google acceptance

The owner's iPhone screenshot showed an earlier QA email with a transparent neon wordmark over a recoloured header. Already delivered message bodies retain their original HTML. Email clients can independently invert colours; the website's saved theme is not transmitted as a mail preference.

Match notifications now use a deliberate warm-paper light base, dark green text, quieter status colours and a pale ticket stub, with explicit dark-mode overrides including the start time and timezone. The original dark header remains. The wordmark is crisp cream with the green Silbo symbol on an opaque dark image, rendered at 960×224 for high-density displays, without glow. The versioned image URL avoids reusing cached transparent artwork. The previous image URL also serves the improved opaque lockup for messages whose image proxy has not cached it. Images-off fallback retains legible alt text. No new font, tracker, dependency or email-image service was added.

Eight focused browser checks passed, including 390px light/dark body/time/status/button contrast of at least 4.5:1 and images-off/narrow-layout checks. All 258 unit tests and lint passed. Strict build passed after one transient OneDrive EBUSY lock on generated output cleared; no validation was skipped. Actual iPhone Gmail recolouring still needs checking on a newly delivered message; browser previews cannot reproduce every mail client's transformations.

Live Cloudflare Worker `f3fbb295-2e74-493c-9844-904a64cec62f` serves the new image (HTTP 200, RGB PNG with no alpha). Notifications function version 17 is active with its existing authentication intact. The deployed diagnostic sent only to Resend's fixed simulator address and was accepted; email sender configuration and VAPID signature checks passed. It did not send a new message to the owner or other fans.

The owner subsequently completed real Google sign-in. Verification found the Google and email identities linked to the original account UUID, saved follows retained, and normal Fan entitlement true. Google callback/account linking is now accepted; magic-link fallback remains available.

[Mail-client dark-mode differences](https://www.litmus.com/blog/the-ultimate-guide-to-dark-mode-for-email-marketers), [Supabase function deployment](https://supabase.com/docs/guides/functions/deploy).
