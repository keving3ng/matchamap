import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useAppFeatures } from '../useAppFeatures'
import { useFeatureToggle } from '../useFeatureToggle'

vi.mock('../useFeatureToggle', () => ({ useFeatureToggle: vi.fn() }))

describe('useAppFeatures', () => {
  it.each([
    ['ENABLE_PASSPORT', 'isPassportEnabled'],
    ['ENABLE_EVENTS', 'isEventsEnabled'],
    ['ENABLE_MENU', 'isMenuEnabled'],
    ['ENABLE_CITY_SELECTOR', 'isCitySelectorEnabled'],
    ['ENABLE_USER_ACCOUNTS', 'isUserAccountsEnabled'],
    ['SHOW_COMING_SOON', 'showComingSoon'],
  ])('maps %s to %s and nothing else', (flag, field) => {
    vi.mocked(useFeatureToggle).mockImplementation((name) => name === flag)
    const { result } = renderHook(() => useAppFeatures())
    const enabled = Object.entries(result.current).filter(([, v]) => v).map(([k]) => k)
    expect(enabled).toEqual([field])
  })
})
