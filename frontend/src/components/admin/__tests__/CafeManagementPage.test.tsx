import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CafeManagementPage } from '../CafeManagementPage'
import { useDataStore } from '../../../stores/dataStore'
import type { Cafe } from '../../../types'
import { api } from '../../../utils/api'

// Mock the data store
vi.mock('../../../stores/dataStore')
const mockUseDataStore = vi.mocked(useDataStore)

// Mock the API
vi.mock('../../../utils/api', () => ({
  api: {
    cafes: {
      update: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    }
  }
}))

// Mock child components that have their own complex functionality
vi.mock('../CafeForm', () => ({
  CafeForm: () => <div data-testid="cafe-form">Cafe Form</div>
}))

vi.mock('../CafeFormWizard', () => ({
  CafeFormWizard: () => <div data-testid="cafe-form-wizard">Cafe Form Wizard</div>
}))

vi.mock('../DrinksManagement', () => ({
  DrinksManagement: () => <div data-testid="drinks-management">Drinks Management</div>
}))

const mockCafeComplete: Cafe = {
  id: 1,
  name: 'Complete Cafe',
  quickNote: 'A great cafe',
  city: 'toronto',
  address: '123 Main St',
  latitude: 43.6532,
  longitude: -79.3832,
  displayScore: 4.5,
  review: 'Excellent matcha and great atmosphere',
  hours: '8am-6pm',
  instagram: '@completecafe',
  instagramPostLink: 'https://instagram.com/p/123',
  tiktokPostLink: 'https://tiktok.com/@user/video/123',
  images: ['image1.jpg', 'image2.jpg'],
  ambianceScore: 4,
  chargeForAltMilk: false,
  source: null,
  createdAt: '2023-01-01T00:00:00Z',
  updatedAt: '2023-01-01T00:00:00Z'
}

const mockCafeIncomplete: Cafe = {
  id: 2,
  name: 'Incomplete Cafe',
  quickNote: 'Missing some fields',
  city: 'montreal',
  address: null,
  latitude: 43.6532,
  longitude: -79.3832,
  displayScore: 3.8,
  review: null,
  hours: null,
  instagram: null,
  instagramPostLink: null,
  tiktokPostLink: null,
  images: null,
  ambianceScore: null,
  chargeForAltMilk: null,
  source: null,
  createdAt: '2023-01-01T00:00:00Z',
  updatedAt: '2023-01-01T00:00:00Z'
}

const mockStore = (allCafes: Cafe[], isLoading = false) =>
  mockUseDataStore.mockReturnValue({
    allCafes,
    fetchCafes: vi.fn(),
    isLoading,
  } as unknown as ReturnType<typeof useDataStore>)

const MISSING_TOOLTIP = /optional field.*missing/

describe('CafeManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockStore([mockCafeComplete, mockCafeIncomplete])
  })

  it('flags only cafes with missing optional fields (0 / false count as present)', () => {
    mockStore([
      { ...mockCafeComplete, id: 1, name: 'Zero Ambiance', ambianceScore: 0, chargeForAltMilk: false },
      mockCafeIncomplete,
    ])
    render(<CafeManagementPage />)
    expect(screen.getAllByTestId('lucide-info')).toHaveLength(1)
  })

  it('missing-fields tooltip opens on tap and closes on outside click', async () => {
    const user = userEvent.setup()
    render(<CafeManagementPage />)

    await user.click(screen.getByTestId('lucide-info'))
    expect(screen.getByText(MISSING_TOOLTIP)).toBeInTheDocument()

    await user.click(document.body)
    await waitFor(() => {
      expect(screen.queryByText(MISSING_TOOLTIP)).not.toBeInTheDocument()
    })
  })

  it.each([
    { search: 'great', city: 'all', visible: ['Complete Cafe'] }, // matches quickNote
    { search: '', city: 'montreal', visible: ['Incomplete Cafe'] },
    { search: '', city: 'all', visible: ['Complete Cafe', 'Incomplete Cafe'] },
  ])('filters by search=$search city=$city', async ({ search, city, visible }) => {
    const user = userEvent.setup()
    render(<CafeManagementPage />)

    if (search) await user.type(screen.getByPlaceholderText('Search cafes by name or city...'), search)
    await user.selectOptions(screen.getByDisplayValue('All Cities'), city)

    for (const name of ['Complete Cafe', 'Incomplete Cafe']) {
      expect(!!screen.queryByText(name)).toBe(visible.includes(name))
    }
  })

  it.each([
    ['Add New Cafe', 'cafe-form-wizard'],
    ['Edit', 'cafe-form'],
    ['Drinks', 'drinks-management'],
  ])('%s opens %s', async (label, testId) => {
    const user = userEvent.setup()
    render(<CafeManagementPage />)
    await user.click(screen.getAllByText(label)[0])
    expect(screen.getByTestId(testId)).toBeInTheDocument()
  })

  it.each([
    [false, 0],
    [true, 1],
  ])('delete requires confirmation (confirmed=%s → %i API calls)', async (confirmed, calls) => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(confirmed)
    vi.mocked(api.cafes.delete).mockResolvedValue(undefined as never)
    render(<CafeManagementPage />)

    await user.click(screen.getAllByLabelText('Delete cafe')[0])

    expect(api.cafes.delete).toHaveBeenCalledTimes(calls)
    if (calls) expect(api.cafes.delete).toHaveBeenCalledWith(mockCafeComplete.id)
  })

  it('shows a loader while loading and an empty state when there are no cafes', () => {
    mockStore([], true)
    const { unmount } = render(<CafeManagementPage />)
    expect(screen.getByTestId('lucide-loader')).toBeInTheDocument()
    unmount()

    mockStore([], false)
    render(<CafeManagementPage />)
    expect(screen.getByText('No cafes found')).toBeInTheDocument()
  })
})
