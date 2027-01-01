import { afterEach, expect, test, vi } from 'vitest'
import { collectActivityPages, useSportActivity } from '../sportActivity'

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  cleanups: [] as Array<() => void>,
}))

vi.mock('react', () => ({
  useEffect(effect: () => () => void) {
    mocks.cleanups.push(effect())
  },
  useState: (initial: unknown) => [initial, vi.fn()],
}))

vi.mock('../../lib/useNow', () => ({ useNow: () => Date.now() }))
vi.mock('../../lib/supabase', () => ({
  getPublicScheduleClient: async () => ({ from: mocks.from }),
}))

afterEach(() => {
  for (const cleanup of mocks.cleanups.splice(0)) cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('sport activity reads wait for a visible tab and resume after it returns', async () => {
  vi.useFakeTimers()
  const activityQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    not: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockResolvedValue({ data: [], error: null }),
  }
  mocks.from.mockReturnValue(activityQuery)
  const tab = Object.assign(new EventTarget(), { visibilityState: 'hidden' })
  vi.stubGlobal('document', tab)

  useSportActivity()
  await vi.advanceTimersByTimeAsync(15 * 60_000)
  expect(mocks.from).not.toHaveBeenCalled()

  tab.visibilityState = 'visible'
  tab.dispatchEvent(new Event('visibilitychange'))
  await vi.advanceTimersByTimeAsync(0)
  expect(mocks.from).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(5 * 60_000)
  expect(mocks.from).toHaveBeenCalledTimes(2)

  tab.visibilityState = 'hidden'
  tab.dispatchEvent(new Event('visibilitychange'))
  await vi.advanceTimersByTimeAsync(15 * 60_000)
  expect(mocks.from).toHaveBeenCalledTimes(2)

  tab.visibilityState = 'visible'
  tab.dispatchEvent(new Event('visibilitychange'))
  await vi.advanceTimersByTimeAsync(0)
  expect(mocks.from).toHaveBeenCalledTimes(3)
})

test('an unavailable later snapshot page discards the partial page set', async () => {
  const fixture = { id: 'a', title: 'Fixture', starts_at: '2027-01-02T12:00:00Z', starts_at_tbd: false, status: 'scheduled', round: null, sports: null, leagues: null }
  const read = vi.fn(async (offset: number) => offset === 0 ? Array(1000).fill(fixture) : null)
  await expect(collectActivityPages(read)).resolves.toBeNull()
  expect(read.mock.calls).toEqual([[0], [1000]])
})
