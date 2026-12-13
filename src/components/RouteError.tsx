import { isRouteErrorResponse, useRouteError } from 'react-router-dom'

export function RouteError() {
  const error = useRouteError()
  const message = error instanceof Error ? error.message : ''
  const moduleFailed = /dynamically imported module|loading chunk|module script|importing a module/i.test(message)
  const missing = isRouteErrorResponse(error) && error.status === 404
  return (
    <main className="mx-auto flex min-h-[70svh] max-w-xl items-center px-5 py-12">
      <section className="silbo-modal-panel w-full rounded-2xl border border-primary/20 bg-surface p-6 text-ink" role="alert">
        <h1 className="text-2xl font-extrabold">{moduleFailed ? 'Let’s refresh this page' : missing ? 'Page not found' : 'This page couldn’t open'}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{moduleFailed ? 'Silbo may have updated while this tab was open, or the connection was interrupted. Reload to try again. Your saved schedule stays in place.' : 'Please try loading the page again. If you’re offline, reconnect first. Your saved schedule stays in place.'}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="silbo-button rounded-lg bg-primary px-4 py-2 font-semibold text-void" onClick={() => window.location.reload()}>Reload page</button>
          <a className="rounded-lg border border-primary/30 px-4 py-2 font-semibold text-primary" href="/">Go to homepage</a>
        </div>
      </section>
    </main>
  )
}
