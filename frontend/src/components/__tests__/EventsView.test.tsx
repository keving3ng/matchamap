import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EventsView } from '../EventsView'
import { COPY } from '../../constants/copy'
import { api } from '../../utils/api'
import { trackEventClick } from '../../utils/analytics'
import type { EventItem } from '../../types'

const mockNavigate = vi.fn()
const dataStore = { fetchEvents: vi.fn(), eventsFetched: false, isLoading: false }

vi.mock('react-router', () => ({ useNavigate: () => mockNavigate }))
vi.mock('../../stores/dataStore', () => ({ useDataStore: () => dataStore }))
vi.mock('../../hooks/useLazyData', () => ({ useLazyData: vi.fn() }))
vi.mock('../../utils/analytics', () => ({ trackEventClick: vi.fn() }))
vi.mock('../../utils/api', () => ({ api: { events: { getAll: vi.fn() } } }))

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  title: 'Tea Ceremony',
  date: 'December 20, 2023',
  time: '2:00 PM',
  location: 'Queen West',
  venue: 'Green Tea House',
  description: 'Learn the tea ceremony.',
  image: '🍵',
  price: '$45',
  featured: false,
  published: true,
  link: 'https://www.instagram.com/p/test1/',
  ...overrides,
})

describe('EventsView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    dataStore.isLoading = false
  })

  it.each([
    { loading: true, items: [], skeleton: true, empty: false },
    { loading: false, items: [], skeleton: false, empty: true },
    { loading: true, items: [makeEvent()], skeleton: false, empty: false },
  ])('loading=$loading with $items.length items → skeleton=$skeleton empty=$empty', ({ loading, items, skeleton, empty }) => {
    dataStore.isLoading = loading
    const { container } = render(<EventsView eventItems={items} />)
    expect(container.querySelector('.animate-pulse') !== null).toBe(skeleton)
    expect(!!screen.queryByText('No upcoming events')).toBe(empty)
  })

  it('marks only featured events with the featured badge', () => {
    render(<EventsView eventItems={[makeEvent({ id: 1, featured: true }), makeEvent({ id: 2 })]} />)
    expect(screen.getAllByText(COPY.events.featuredEvent)).toHaveLength(1)
  })

  it('View Details tracks the click and opens the event page', async () => {
    render(<EventsView eventItems={[makeEvent({ id: 7 })]} />)
    await userEvent.click(screen.getByText(COPY.events.viewDetails))
    expect(trackEventClick).toHaveBeenCalledWith(7)
    expect(mockNavigate).toHaveBeenCalledWith('/events/7')
  })

  it('View Cafe is shown only for events linked to a cafe and opens it on the map', async () => {
    render(<EventsView eventItems={[makeEvent({ id: 1, cafeId: 42 }), makeEvent({ id: 2 })]} />)
    const buttons = screen.getAllByText(COPY.events.viewCafe)
    expect(buttons).toHaveLength(1)
    await userEvent.click(buttons[0])
    expect(mockNavigate).toHaveBeenCalledWith('/', { state: { selectedCafeId: 42 } })
  })

  it('loads and shows past events on demand', async () => {
    vi.mocked(api.events.getAll).mockResolvedValue({ events: [makeEvent({ id: 9, title: 'Old Tasting' })] } as never)
    render(<EventsView eventItems={[makeEvent()]} />)

    await userEvent.click(screen.getByText(COPY.events.showPastEvents))

    expect(api.events.getAll).toHaveBeenCalledWith({ upcoming: false })
    expect(await screen.findByText('Old Tasting')).toBeInTheDocument()
    expect(screen.getByText(COPY.events.hidePastEvents)).toBeInTheDocument()
  })

  it.each([
    [new TypeError('Failed to fetch'), COPY.events.networkError],
    [new Error('500'), COPY.events.failedToLoadPastEvents],
  ])('shows an error when past events fail to load (%s)', async (error, message) => {
    vi.mocked(api.events.getAll).mockRejectedValue(error)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<EventsView eventItems={[makeEvent()]} />)

    await userEvent.click(screen.getByText(COPY.events.showPastEvents))

    expect(await screen.findByText(message)).toBeInTheDocument()
  })
})
