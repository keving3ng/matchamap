import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { useLocationStore } from '../locationStore'
import { createMockCoordinates, createMockLocationError } from '../../test/helpers'

const KEY = 'matchamap_user_location'
const HOUR = 60 * 60 * 1000
const coords = createMockCoordinates(43.6532, -79.3832)
const error = createMockLocationError(1, 'Permission denied')

const store = () => useLocationStore.getState()

const writeStored = (timestamp: number | undefined, raw?: string) => {
  localStorage.setItem(
    KEY,
    raw ?? JSON.stringify({ state: { coordinates: { latitude: 1, longitude: 2, accuracy: 3 } }, version: 0, timestamp })
  )
}

describe('locationStore', () => {
  beforeEach(() => {
    useLocationStore.setState({ coordinates: null, error: null, loading: false, permission: null })
    localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('setCoordinates clears error and loading', () => {
    useLocationStore.setState({ error, loading: true })
    store().setCoordinates(coords)
    expect(store()).toMatchObject({ coordinates: coords, error: null, loading: false })
  })

  it('setError clears loading but keeps coordinates', () => {
    useLocationStore.setState({ coordinates: coords, loading: true })
    store().setError(error)
    expect(store()).toMatchObject({ coordinates: coords, error, loading: false })
  })

  it('clearLocation resets location state but keeps permission', () => {
    useLocationStore.setState({ coordinates: coords, error, loading: true, permission: 'granted' })
    store().clearLocation()
    expect(store()).toMatchObject({ coordinates: null, error: null, loading: false, permission: 'granted' })
  })

  it('persists only coordinates, with a timestamp', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
    useLocationStore.setState({ error, loading: true, permission: 'granted' })
    store().setCoordinates(coords)

    const stored = JSON.parse(localStorage.getItem(KEY)!)
    expect(Object.keys(stored.state)).toEqual(['coordinates'])
    expect(stored.state.coordinates).toMatchObject({ latitude: 43.6532, longitude: -79.3832 })
    expect(stored.timestamp).toBe(1_000_000)
  })

  it('swallows localStorage write errors', () => {
    const spy = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded')
    })
    expect(() => store().setCoordinates(coords)).not.toThrow()
    expect(store().coordinates).toEqual(coords)
    spy.mockRestore()
  })

  describe('rehydration', () => {
    it('restores coordinates younger than one hour', async () => {
      writeStored(Date.now() - HOUR + 60_000)
      await useLocationStore.persist.rehydrate()
      expect(store().coordinates).toMatchObject({ latitude: 1, longitude: 2 })
    })

    it('drops and removes coordinates older than one hour', async () => {
      writeStored(Date.now() - HOUR)
      await useLocationStore.persist.rehydrate()
      expect(store().coordinates).toBeNull()
      expect(localStorage.getItem(KEY)).toBeNull()
    })

    it('ignores corrupted stored data', async () => {
      writeStored(undefined, '{not json')
      await expect(useLocationStore.persist.rehydrate()).resolves.not.toThrow()
      expect(store().coordinates).toBeNull()
    })
  })
})
