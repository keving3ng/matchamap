import { describe, it, expect, beforeEach } from 'vitest'
import { useCafeStore } from '../cafeStore'
import { useDataStore } from '../dataStore'
import { useLocationStore } from '../locationStore'
import { createMockCoordinates } from '../../test/helpers'
import type { Cafe } from '../../../../shared/types'

const cafe = (id: number, city: string, latitude: number, longitude: number) =>
  ({ id, name: `Cafe ${id}`, city, latitude, longitude }) as Cafe

const cafes = [cafe(1, 'toronto', 43.6532, -79.3832), cafe(2, 'montreal', 45.5017, -73.5673)]
const cafesWithDistance = () => useCafeStore.getState().cafesWithDistance

describe('cafeStore (derived cafesWithDistance)', () => {
  beforeEach(() => {
    useLocationStore.setState({ coordinates: null })
    useDataStore.setState({ allCafes: [] })
  })

  it('recomputes when cafes load, keeping every city and null distances without a location', () => {
    useDataStore.setState({ allCafes: cafes })

    expect(cafesWithDistance().map((c) => c.id)).toEqual([1, 2])
    expect(cafesWithDistance().every((c) => c.distanceInfo === null)).toBe(true)
  })

  it('adds distances when the user location is set and removes them when cleared', () => {
    useDataStore.setState({ allCafes: cafes })
    useLocationStore.getState().setCoordinates(createMockCoordinates(43.6532, -79.3832))

    const byId = Object.fromEntries(cafesWithDistance().map((c) => [c.id, c.distanceInfo]))
    expect(byId[1]?.kilometers).toBeCloseTo(0, 1)
    expect(byId[2]?.kilometers).toBeGreaterThan(400)

    useLocationStore.getState().clearLocation()
    expect(cafesWithDistance().every((c) => c.distanceInfo === null)).toBe(true)
  })
})
