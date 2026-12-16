import { Link } from 'react-router-dom'
import { LinkButton, Panel, PanelHeading } from '../components/ui'
import { useDocumentMeta } from '../lib/seo'

const DISCORD_INSTALL_URL = 'https://discord.com/oauth2/authorize?client_id=1581876025359601876'

export function DiscordPage() {
  useDocumentMeta({ title: 'Silbo for Discord — sports schedules for your server', description: 'Add Silbo Sports to Discord. Search fixtures in your local time and link your existing Silbo Fan account for private saved schedules.', canonicalPath: '/discord' })
  return <article className="mx-auto max-w-3xl space-y-6">
    <header className="programme-heading space-y-4">
      <h1 className="font-display text-3xl text-ink sm:text-5xl">Your sports. In your Discord.</h1>
      <p className="max-w-2xl text-base text-muted">Find the next game without leaving the chat. Silbo shows start times in each viewer’s local time and links straight to the event.</p>
      <div className="flex flex-wrap gap-3">
        <a className="silbo-button inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 py-3 font-bold text-void focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" href={DISCORD_INSTALL_URL} target="_blank" rel="noopener noreferrer">Add to Discord</a>
        <LinkButton to="/account#discord" variant="ghost">Manage your connection</LinkButton>
      </div>
      <p className="text-sm text-muted">Free to install. You’ll need permission to manage the Discord server. No administrator permission or access to conversations is requested.</p>
    </header>
    <Panel>
      <PanelHeading title="Get started" />
      <ol className="list-decimal space-y-4 pl-5 text-ink/85">
        <li><strong>Add Silbo to your server.</strong> Choose your server in Discord and approve slash-command access.</li>
        <li><strong>Find a fixture.</strong> Type <code>/next</code> or <code>/schedule</code>, choose the Silbo Sports command, and type part of a team, player or competition name. Uppercase, accents and missing spaces are fine. Pick the autocomplete suggestion with the right sport label. If you submit a misspelling, Silbo may suggest names for you to try. Replies are visible only to you.</li>
        <li><strong>Bring your Fan account with you.</strong> Run <code>/link</code>, open its private link, and sign in to your existing Silbo account. Approve the displayed Discord identity, then run <code>/confirm</code> back in Discord within ten minutes. If signing in takes you away, reopen the private link.</li>
      </ol>
    </Panel>
    <Panel>
      <PanelHeading title="What you can do" />
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Free and Silbo Fan Discord features</caption>
          <thead><tr className="border-b border-primary/15"><th scope="col" className="py-3 pr-4">Access</th><th scope="col" className="py-3">Features</th></tr></thead>
          <tbody>
            <tr className="border-b border-primary/15"><th scope="row" className="py-4 pr-4 align-top">Free</th><td className="py-4">Search upcoming fixtures, see local start times, open event details, and reach the community league builder with <code>/leagues</code>.</td></tr>
            <tr><th scope="row" className="py-4 pr-4 align-top">Silbo Fan</th><td className="py-4">Use <code>/myschedule</code> to privately retrieve your next five saved public fixtures within seven days. Your existing subscription works here; no second subscription is needed.</td></tr>
          </tbody>
        </table>
      </div>
      <LinkButton to="/pricing" variant="subtle">View Silbo Fan</LinkButton>
    </Panel>
    <section className="space-y-3" aria-label="Discord help">
      <details className="rounded-card border border-primary/15 bg-surface p-4"><summary className="cursor-pointer font-semibold text-ink">Where are my settings?</summary><p className="mt-3 text-sm text-muted">Your <Link className="font-semibold text-primary" to="/account#discord">Silbo account page</Link> shows the connected Discord identity and lets you disconnect. Use <code>/status</code> to check Fan access and <code>/unlink</code> to disconnect in Discord. Disconnecting does not cancel your subscription. Server admins can manage installation and command permissions in Discord’s Server Settings → Integrations.</p></details>
      <details className="rounded-card border border-primary/15 bg-surface p-4"><summary className="cursor-pointer font-semibold text-ink">Can the bot read our conversations or post reminders?</summary><p className="mt-3 text-sm text-muted">This version answers commands privately and does not read conversations, send unsolicited DMs, or schedule channel posts. Discord reminders and server-wide feeds are not available yet. Existing email and browser reminders remain available through Silbo.</p></details>
      <details className="rounded-card border border-primary/15 bg-surface p-4"><summary className="cursor-pointer font-semibold text-ink">Can we run a community league?</summary><p className="mt-3 text-sm text-muted">Use <code>/leagues</code> to open the website builder, add teams and fixtures, and enable a share link. Registration, standings, result approval, brackets and trophies are being planned. Private community fixtures are not included in the bot’s saved-schedule command yet.</p></details>
      <details className="rounded-card border border-primary/15 bg-surface p-4"><summary className="cursor-pointer font-semibold text-ink">Why is a game missing or its time unconfirmed?</summary><p className="mt-3 text-sm text-muted">Search results include only upcoming fixtures verified in the past 48 hours. Some teams, players or competitions may have no published fixtures in Silbo. Date-only tournaments stay labelled as time unconfirmed. Check the event’s official source before travel. Type <code>/help</code> for the command list.</p></details>
    </section>
  </article>
}
