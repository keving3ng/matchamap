import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useRouteVisualization } from '../useRouteVisualization'
import { fetchWalkingRoute } from '../../utils/routing'

vi.mock('../../utils/routing', () => ({ fetchWalkingRoute: vi.fn() }))

const route = { coordinates: [{ lat: 43.6532, lng: -79.3832 }], distance: 2.1, duration: 25 }
const start = { lat: 43.6532, lng: -79.3832 }
const end = { lat: 43.655, lng: -79.385 }
const fetchMock = vi.mocked(fetchWalkingRoute)

const setup = () => renderHook(() => useRouteVisualization())
const load = async (r: ReturnType<typeof setup>['result'], from = start, cafeId = 1) => {
  await act(async () => {
    await r.current.loadRoute(from, end, cafeId)
  })
}

describe('useRouteVisualization', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('loads and shows a route for a cafe', async () => {
    fetchMock.mockResolvedValue(route)
    const { result } = setup()
    await load(result)
    expect(result.current).toMatchObject({ route, showRoute: true, routeCafeId: 1, isLoadingRoute: false, routeError: null })
  })

  it.each([
    [new Error('Network error'), 'Network error'],
    ['not an Error', 'Failed to load route'],
  ])('on failure (%s) clears the route and reports %s', async (thrown, message) => {
    fetchMock.mockResolvedValueOnce(route).mockRejectedValueOnce(thrown)
    const { result } = setup()
    await load(result)
    await load(result, start, 2)
    expect(result.current).toMatchObject({ route: null, showRoute: false, routeCafeId: null, routeError: message })
  })

  it.each([
    ['reuses the cached route when the user moved < 50m', { lat: 43.6533, lng: -79.3832 }, 1, 1],
    ['refetches when the user moved > 50m', { lat: 43.6582, lng: -79.3832 }, 1, 2],
    ['fetches separately for a different cafe', start, 2, 2],
  ])('%s', async (_, secondStart, secondCafe, expectedFetches) => {
    fetchMock.mockResolvedValue(route)
    const { result } = setup()
    await load(result)
    await load(result, secondStart, secondCafe)
    expect(fetchMock).toHaveBeenCalledTimes(expectedFetches)
    expect(result.current.showRoute).toBe(true)
  })

  it('clearRoute resets route and error; loading again clears a previous error', async () => {
    fetchMock.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(route)
    const { result } = setup()
    await load(result)
    expect(result.current.routeError).toBe('boom')
    await load(result)
    expect(result.current.routeError).toBeNull()

    act(() => result.current.clearRoute())
    expect(result.current).toMatchObject({ route: null, showRoute: false, routeCafeId: null, routeError: null })
  })

  it('toggleRoute flips visibility', () => {
    const { result } = setup()
    act(() => result.current.toggleRoute())
    expect(result.current.showRoute).toBe(true)
  })
})
