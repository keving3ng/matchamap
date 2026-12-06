import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StatsPage } from '../StatsPage'
import { api } from '../../../utils/api'
import type { CafeStats } from '../../../../../shared/types'

// Mock the API
vi.mock('../../../utils/api', () => ({
  api: {
    adminAnalytics: {
      getCafeStats: vi.fn(),
    }
  }
}))

const mockCafeStats: CafeStats[] = [
  {
    id: 1,
    name: 'Matcha Cafe A',
    city: 'toronto',
    neighborhood: 'Downtown',
    slug: 'matcha-cafe-a',
    views: 1000,
    directions_clicks: 200,
    anonymous_passport_marks: 50,
    authenticated_checkins: 300, // most check-ins
    instagram_clicks: 100,
    tiktok_clicks: 50,
  },
  {
    id: 2,
    name: 'Matcha Cafe B',
    city: 'toronto',
    neighborhood: 'Midtown',
    slug: 'matcha-cafe-b',
    views: 500,
    directions_clicks: 900, // most directions, fewest views
    anonymous_passport_marks: 25,
    authenticated_checkins: 15,
    instagram_clicks: 40,
    tiktok_clicks: 20,
  },
  {
    id: 3,
    name: 'Matcha Cafe C',
    city: 'toronto',
    neighborhood: 'East End',
    slug: 'matcha-cafe-c',
    views: 2000,
    directions_clicks: 500,
    anonymous_passport_marks: 100,
    authenticated_checkins: 80,
    instagram_clicks: 200,
    tiktok_clicks: 100,
  },
]

const getStats = vi.mocked(api.adminAnalytics.getCafeStats)
const firstDataRow = () => screen.getAllByRole('row')[1].textContent

describe('StatsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows an error and recovers on retry', async () => {
    const user = userEvent.setup()
    getStats.mockRejectedValueOnce(new Error('Network error')).mockResolvedValue({ stats: mockCafeStats })

    render(<StatsPage />)

    expect(await screen.findByRole('heading', { name: /Failed to load analytics/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /retry/i }))
    expect(await screen.findByText('Matcha Cafe A')).toBeInTheDocument()
  })

  it('shows the empty state when there are no stats', async () => {
    getStats.mockResolvedValue({ stats: [] })
    render(<StatsPage />)
    expect(await screen.findByText(/No data available yet/i)).toBeInTheDocument()
  })

  it('shows totals and per-cafe CTR', async () => {
    getStats.mockResolvedValue({ stats: mockCafeStats })
    render(<StatsPage />)

    expect(await screen.findByText('3,500')).toBeInTheDocument() // total views
    expect(screen.getByText('1,600')).toBeInTheDocument() // total directions
    const rowA = screen.getByText('Matcha Cafe A').closest('tr')!
    expect(rowA.textContent).toContain('20.0%') // 200 / 1000
  })

  it('shows 0.0% CTR (not NaN) for a cafe with zero views', async () => {
    getStats.mockResolvedValue({
      stats: [{ ...mockCafeStats[0], name: 'New Cafe', views: 0, directions_clicks: 0 }],
    })
    render(<StatsPage />)
    await screen.findByText('New Cafe')
    expect(screen.getAllByText('0.0%').length).toBeGreaterThan(0)
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument()
  })

  it.each([
    { clicks: [], first: 'Matcha Cafe C' }, // default: views desc
    { clicks: [/Views/i], first: 'Matcha Cafe B' }, // same header toggles to asc
    { clicks: [/Views/i, /Views/i], first: 'Matcha Cafe C' }, // and back to desc
    { clicks: [/Directions/i], first: 'Matcha Cafe B' },
    { clicks: [/Check-ins/i], first: 'Matcha Cafe A' },
  ])('sorting after clicking $clicks puts $first first', async ({ clicks, first }) => {
    const user = userEvent.setup()
    getStats.mockResolvedValue({ stats: mockCafeStats })
    render(<StatsPage />)
    await screen.findByText('Matcha Cafe A')

    for (const name of clicks) await user.click(screen.getByRole('button', { name }))

    expect(firstDataRow()).toContain(first)
  })
})
