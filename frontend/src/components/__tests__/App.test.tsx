import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { App } from '../../App'

const features = { showComingSoon: true }
const auth = { isAuthenticated: false, user: null as { role: string } | null }

vi.mock('../../hooks/useAppFeatures', () => ({ useAppFeatures: () => features }))
vi.mock('../../stores/authStore', () => ({
  useAuthStore: () => ({ ...auth, getCurrentUser: () => Promise.resolve() }),
}))
vi.mock('../ComingSoon', () => ({ default: () => <div data-testid="coming-soon" /> }))
vi.mock('../Header', () => ({ default: () => null }))
vi.mock('../BottomNavigation', () => ({ default: () => null }))
vi.mock('../SessionExpiredDialog', () => ({ SessionExpiredDialog: () => null }))
vi.mock('../AppRoutes', () => ({ default: () => <div data-testid="app-routes" /> }))

describe('App coming-soon gate', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it.each([
    { name: 'gate off', comingSoon: false, unlocked: false, role: null, gated: false },
    { name: 'gate on, anonymous', comingSoon: true, unlocked: false, role: null, gated: true },
    { name: 'gate on, non-admin user', comingSoon: true, unlocked: false, role: 'user', gated: true },
    { name: 'gate on, password unlocked this session', comingSoon: true, unlocked: true, role: null, gated: false },
    { name: 'gate on, admin bypass', comingSoon: true, unlocked: false, role: 'admin', gated: false },
  ])('$name → gated=$gated', ({ comingSoon, unlocked, role, gated }) => {
    features.showComingSoon = comingSoon
    auth.isAuthenticated = role !== null
    auth.user = role ? { role } : null
    if (unlocked) sessionStorage.setItem('matchamap_unlocked', 'true')

    render(<App />)

    expect(!!screen.queryByTestId('coming-soon')).toBe(gated)
    expect(!!screen.queryByTestId('app-routes')).toBe(!gated)
  })
})
