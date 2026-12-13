import { describe, expect, it } from 'vitest'
import { suggestViewingRegion } from '../viewingRegion'

describe('viewing region suggestions', () => {
  it('uses a Canadian browser time zone despite an en-US browser language', () => {
    expect(suggestViewingRegion('America/Toronto', 'en-US')).toBe('CA')
    expect(suggestViewingRegion('America/Vancouver', 'en-US')).toBe('CA')
  })
  it('does not mistake locale script tags for country codes', () => {
    expect(suggestViewingRegion('UTC', 'zh-Hant-CA')).toBe('CA')
    expect(suggestViewingRegion('UTC', 'invalid_locale')).toBe('US')
  })
})
