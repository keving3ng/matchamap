import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BottomNavigation } from '../BottomNavigation'

const mockNavigate = vi.fn()
let pathname = '/'
let features = { isPassportEnabled: true, isEventsEnabled: true }

vi.mock('react-router', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname }),
}))
vi.mock('../../hooks/useFeatureToggle', () => ({ getCurrentEnvironment: () => 'production' }))
vi.mock('../../hooks/useAppFeatures', () => ({ useAppFeatures: () => features }))

const LABELS = ['Map', 'List', 'Events', 'Passport']
const activeLabels = () =>
  LABELS.filter((label) => screen.queryByText(label)?.closest('button')?.classList.contains('text-green-600'))

describe('BottomNavigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pathname = '/'
    features = { isPassportEnabled: true, isEventsEnabled: true }
  })

  it.each([
    ['/', ['Map']],
    ['/list', ['List']],
    ['/events', ['Events']],
    ['/passport', ['Passport']],
    ['/toronto/some-cafe', []], // cafe detail page: no tab active
    ['/admin/cafes', ['Map']], // known single-segment route is not a detail page
    ['/unknown', ['Map']],
  ])('highlights the right tab for %s', (path, expected) => {
    pathname = path
    render(<BottomNavigation />)
    expect(activeLabels()).toEqual(expected)
  })

  it.each([
    ['Map', '/'],
    ['List', '/list'],
    ['Events', '/events'],
    ['Passport', '/passport'],
  ])('navigates when %s is tapped', async (label, path) => {
    render(<BottomNavigation />)
    await userEvent.click(screen.getByText(label))
    expect(mockNavigate).toHaveBeenCalledWith(path)
  })

  it.each([
    [{ isPassportEnabled: false, isEventsEnabled: true }, ['Map', 'List', 'Events']],
    [{ isPassportEnabled: true, isEventsEnabled: false }, ['Map', 'List', 'Passport']],
    [{ isPassportEnabled: false, isEventsEnabled: false }, ['Map', 'List']],
  ])('hides tabs behind disabled feature flags %o', (flags, visible) => {
    features = flags
    render(<BottomNavigation />)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(visible)
  })
})
