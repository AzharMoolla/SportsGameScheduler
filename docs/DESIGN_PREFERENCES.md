# Owner design preferences

- Avoid plain underlined text as the default for navigation or actions. Use clearly styled controls with visible keyboard focus. Keep contextual underlines where they help identify an important inline link: the owner explicitly endorsed “Manage your subscription”. Preserve readable source/licence, policy and editorial links; do not globally remove link affordances.
- Header controls share a 44px height and consistent hover/focus surfaces. Account state must not change the control height.
- Streaming/watch controls have soft, short hover/press feedback, with reduced-motion support and no delayed navigation.
- Convex CRT glass should be most visible on decorative background/edges. Keep reading and interactive panels clear. Desktop edge-pointer response is local decoration, with no persistence/network tracking, no React updates per pointer move and no idle animation loop. Touch/reduced-motion users retain a static treatment.
- Use accent colour selectively. On pricing, only “big moment.” is accented in the main headline.
- Glass reaches the viewport edges without an inset rounded frame or green perimeter strip. A visible header control reduces motion and costly decoration per device and honors the OS preference. Prioritize software-rendered/mobile performance over live full-screen distortion.
- Retro cursors use the site’s cream/green palette and a subtle edge bend, retaining an exact hotspot and native text/resize/disabled semantics. Small poster art and the globe can carry stronger texture/gloss than reading surfaces.
- Preserve the sports poster/Channel S identity without unnecessary channel-code chips, badges or generic decorative UI.

- Header priority is search, then account/sign-in, followed by compact effects/theme/language controls at the outer corner. The search trigger matches the other controls. Open search uses a pill field and floating fixture results with soft open/close motion and optional backdrop blur; retain reduced-effects support and keyboard focus management.
