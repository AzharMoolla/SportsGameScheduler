// Original long-form copy for the standalone editorial pages (/about, /how-it-works, /faq) and the
// homepage explainer, written for sports fans.

export type Faq = { q: string; a: string }

export const aboutContent = {
  title: 'About Silbo Sports',
  intro:
    'Silbo Sports is a personal, multi-sport schedule. It takes the fixtures scattered across dozens of leagues and tournaments and brings the ones you care about into a single view, in your local time, that you can sync, export and share.',
  sections: [
    {
      heading: 'Why we built it',
      paragraphs: [
        'Following sport across more than one league quickly becomes a chore of open tabs and mental arithmetic. A Premier League kickoff, an NBA tip-off, a Formula 1 qualifying session and a UFC main card are each published on a different site, in a different time zone, in a different format. Working out when any of them actually starts where you live — and remembering to be there — is the part nobody enjoys.',
        'Silbo Sports exists to remove that friction. Choose the teams, leagues, players, drivers and fighters you follow, and we assemble their upcoming events into one schedule with every start time already converted to the time zone on your device. No spreadsheets, no offset math, no missed kickoffs.',
      ],
    },
    {
      heading: 'What it covers',
      paragraphs: [
        'Silbo spans soccer, basketball, American football, hockey, tennis, golf, motorsport, combat sports, baseball, track and field, and the Olympic and federation sports, alongside a growing set of expansion sports like cricket, rugby and esports. You can also build and share your own custom league schedules for local clubs, teams and community sport that no mainstream provider covers.',
        'Schedules are aggregated from publicly available sources and are best-effort: times, venues and broadcast details come from third parties and can change. We work to keep them accurate, and a subscribed calendar feed updates in place when they move — but for travel or money decisions you should always confirm against the official source.',
      ],
    },
    {
      heading: 'Built for fans',
      paragraphs: [
        'Silbo Sports is free to use, with no ads or affiliate promotions. Our focus is helping fans follow the sports they love, with clear schedules, local times and useful calendar tools.',
      ],
    },
  ],
}

export const scheduleHelpLinks = [
  { label: 'Create and share a league schedule', href: '/blog/make-a-league-schedule' },
  { label: 'Publish a tournament schedule from a spreadsheet', href: '/blog/publish-tournament-schedule-from-csv' },
  { label: 'Get alerts for games you follow', href: '/blog/sports-game-alerts-email-push-calendar' },
]

export const scheduleEvidenceLink = { label: 'How we verify schedules and viewing links', href: '/blog/how-silbo-verifies-sports-schedules' }

export const howItWorksContent = {
  title: 'How Silbo Sports works',
  intro:
    'Three steps: follow what you care about, see every start time in your local zone, then sync, export or get reminded. Here is what each one does.',
  steps: [
    {
      heading: '1. Follow what you care about',
      paragraphs: [
        'Search for a team, country, league, player, driver, fighter or tournament and follow it. You can follow across sports and competitions at once — a national team for international football, a club for a league season, a Formula 1 team for the year, and a fighter for their next bout can all sit in the same schedule. You do not need an account to start; your picks are saved in your browser, and signing in syncs them across your devices.',
      ],
    },
    {
      heading: '2. See every start time in your local zone',
      paragraphs: [
        'Silbo converts each event from its venue time to the time zone on your device, so a kickoff, tip-off, lights-out or first pitch is shown when it actually happens where you are. Multi-session events like a Formula 1 weekend or a fight card are broken out so you can see practice, qualifying and the race — or the prelims and the main event — as separate entries.',
      ],
    },
    {
      heading: '3. Sync, export or get reminded',
      paragraphs: [
        'Add any event to your phone or desktop calendar, or subscribe once to a live calendar feed that updates in place when times change. Export your schedule as a calendar file, a shareable image or plain text, and include calendar reminders before an event starts. Where regional viewing options are available, the event page links to them.',
      ],
    },
  ],
}

export const faqContent = {
  title: 'Frequently asked questions',
  intro: 'Common questions about how Silbo Sports works, what it covers, and how your data is handled.',
  faqs: [
    {
      q: 'Is Silbo Sports free?',
      a: 'Core schedules are free: explore sports, follow teams, see local start times and download a one-time calendar. Silbo Fan adds managed reminders and live calendar sync for US$5/month or US$25/year. Silbo has no ads or affiliate promotions.',
    },
    {
      q: 'Do I need an account?',
      a: 'No. You can follow teams and build a schedule without signing in — your picks are stored in your browser. Signing in syncs your schedule and preferences across devices. Managed alerts and live calendar subscriptions also require an active Silbo Fan plan.',
    },
    {
      q: 'Which sports and leagues are covered?',
      a: 'Browse soccer, basketball, American football, hockey, golf, motorsport, combat sports, baseball, rugby, handball, darts and esports. Coverage varies by competition and season; each sport page shows the fixtures currently available. Check your teams and games before subscribing. You can also create custom league schedules for sports our providers do not track.',
    },
    {
      q: 'How are start times converted?',
      a: 'Every event is converted from its venue time to the time zone on your device, so you see when it starts where you are. You can also pick a different city or time zone if you are planning around another location.',
    },
    {
      q: 'How accurate are the schedules?',
      a: 'Schedules are aggregated from publicly available sources and are best-effort. Times, venues and broadcast details come from third parties and can change without notice. A subscribed calendar feed updates in place when they move, but you should confirm against official sources before travelling or making plans.',
    },
    {
      q: 'How does calendar sync work?',
      a: 'You can add a single event to your calendar as a one-off, or subscribe once to a live feed (an .ics URL) that your calendar app refreshes on its own. When a time in your feed changes, the entry updates in place — you do not have to re-add anything.',
    },
    {
      q: 'Can I share a schedule with friends?',
      a: 'Yes. You can export your schedule as a calendar file, an image or plain text to share, and custom league schedules can be published with a public share link for families, teams and clubs.',
    },
    {
      q: 'How do reminders work?',
      a: 'With a signed-in Silbo Fan account, enable email or browser push in Alert settings and choose a lead time for the teams, competitions or events you follow. You can also follow a synced custom league that you own.',
    },
    {
      q: 'Can I share a tournament schedule from a spreadsheet?',
      a: 'Create a schedule in Community Schedules and import a CSV of the confirmed fixtures. Sign in to sync your schedule and enable a read-only share link. Guests can download a calendar file.',
    },
    {
      q: 'What data do you collect?',
      a: 'If you use Silbo without an account, your picks stay in your browser. If you sign in, we store your email, your follows and your display preferences so your schedule follows you across devices. We do not sell your data, and ad-tracking cookies do not load until you accept them. See the Privacy Policy for the full detail.',
    },
    {
      q: 'Where do the "where to watch" links go?',
      a: 'They point directly to broadcasters and streaming services that carry an event in your region. Silbo does not add affiliate tracking or earn a commission from these links. Availability and subscription requirements depend on the broadcaster.',
    },
  ] as Faq[],
}
