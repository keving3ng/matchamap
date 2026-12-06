import { describe, it, expect } from 'vitest'
import { calculateHaversineDistance, formatDistance, calculateWalkTime, calculateCafeDistances } from '../distance'
import type { Coordinates } from '../distance'

const downtown: Coordinates = { latitude: 43.6532, longitude: -79.3832 }
const yorkville: Coordinates = { latitude: 43.6708, longitude: -79.3915 }

describe('calculateHaversineDistance', () => {
  it('returns ~2.1 km between downtown Toronto and Yorkville', () => {
    expect(calculateHaversineDistance(downtown, yorkville)).toBeCloseTo(2.07, 1)
  })

  it('returns 0 for identical points', () => {
    expect(calculateHaversineDistance(downtown, downtown)).toBe(0)
  })

  it('handles opposite hemispheres (Sydney → London ≈ 17,000 km)', () => {
    const d = calculateHaversineDistance({ latitude: -33.8688, longitude: 151.2093 }, { latitude: 51.5074, longitude: -0.1278 })
    expect(d).toBeGreaterThan(16000)
    expect(d).toBeLessThan(18000)
  })
})

describe('formatDistance', () => {
  it.each([
    [0.05, 'km', '50m'],
    [0.15, 'km', '0.15 km'],
    [0.5, 'miles', '0.5 miles'],
    [2.7, 'km', '2.7 km'],
    [15.7, 'km', '16 km'],
    [25.3, 'miles', '25 miles'],
  ] as const)('%s %s -> %s', (distance, unit, expected) => {
    expect(formatDistance(distance, unit)).toBe(expected)
  })
})

describe('calculateWalkTime', () => {
  it.each([
    [0, '< 1 min'],
    [0.005, '< 1 min'],
    [0.05, '1 min'],
    [1.0, '12 min'],
    [5.0, '1h'],
    [7.5, '1h 30m'],
  ])('%s km -> %s', (km, expected) => {
    expect(calculateWalkTime(km)).toBe(expected)
  })
})

describe('calculateCafeDistances', () => {
  const cafes = [
    { id: 1, latitude: 43.6532, longitude: -79.3832 },
    { id: 2, latitude: 43.6708, longitude: -79.3915 },
  ]

  it('adds distance info and keeps cafe fields', () => {
    const result = calculateCafeDistances(downtown, cafes)
    expect(result.map((c) => c.id)).toEqual([1, 2])
    expect(result[0].distanceInfo!.kilometers).toBe(0)
    expect(result[1].distanceInfo!.formattedKm).toBe('2.1 km')
  })

  it('returns null distance info without a user location', () => {
    expect(calculateCafeDistances(null, cafes).every((c) => c.distanceInfo === null)).toBe(true)
  })
})
