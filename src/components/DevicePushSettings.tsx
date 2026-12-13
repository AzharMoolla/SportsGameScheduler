import { useCallback, useEffect, useState } from 'react'
import { Button, Panel } from './ui'
import { readDevicePushState, showLocalPushTest, type DevicePushState } from '../lib/push'
import { t } from '../lib/i18n'

export function DevicePushSettings({ userId, available, busy, locale, onToggle }: {
  userId: string; available: boolean; busy: boolean; locale?: string;
  onToggle: (enabled: boolean) => Promise<void>;
}) {
  const [status, setStatus] = useState<DevicePushState | 'checking' | 'error'>('checking')
  const [testMessage, setTestMessage] = useState('')
  const [testing, setTesting] = useState(false)
  const text = (key: string) => t(`push.device.${key}`, undefined, locale)
  const refresh = useCallback(async () => {
    try { setStatus(await readDevicePushState(userId)) } catch { setStatus('error') }
  }, [userId])
  useEffect(() => {
    let active = true
    const check = () => { if (document.visibilityState !== 'hidden') void readDevicePushState(userId).then(s => { if (active) setStatus(s) }).catch(() => { if (active) setStatus('error') }) }
    check()
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => { active = false; window.removeEventListener('focus', check); document.removeEventListener('visibilitychange', check) }
  }, [userId, available])
  async function toggle(on: boolean) { await onToggle(on); await refresh() }
  async function test() {
    setTesting(true)
    try { await showLocalPushTest(); setTestMessage(text('testSent')) }
    catch { setTestMessage(text('testFailed')) }
    finally { setTesting(false) }
  }
  const canEnable = available && (status === 'not-enabled' || status === 'error')
  return <Panel className="space-y-3 text-sm text-muted">
    <h2 className="font-semibold text-ink">{text('title')}</h2>
    <p>{text('intro')}</p>
    <p aria-live="polite" className="font-semibold text-ink/85">{text(status)}</p>
    {status === 'install-required' && <ol className="list-decimal space-y-1 pl-5">
      <li>{text('installOne')}</li><li>{text('installTwo')}</li><li>{text('installThree')}</li>
    </ol>}
    {status === 'blocked' && <p>{text('unblock')}</p>}
    {!available && <p>{text('unavailable')}</p>}
    <div className="flex flex-wrap gap-2">
      {canEnable && <Button disabled={busy} onClick={() => void toggle(true)}>{text('enable')}</Button>}
      {status === 'enabled' && <>
        <Button disabled={busy || testing} onClick={() => void test()}>{text('test')}</Button>
        <Button variant="ghost" disabled={busy} onClick={() => void toggle(false)}>{text('disable')}</Button>
      </>}
      {(status === 'error' || status === 'blocked') && <Button variant="ghost" disabled={busy} onClick={() => void refresh()}>{text('checkAgain')}</Button>}
    </div>
    {testMessage && <p aria-live="polite">{testMessage}</p>}
  </Panel>
}
