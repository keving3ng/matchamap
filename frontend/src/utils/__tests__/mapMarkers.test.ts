import { describe, it, expect } from 'vitest'
import { createMatchaMarker } from '../mapMarkers'
import type { Cafe } from '../../types'

const cafe: Cafe = {
  id: 1,
  name: 'Test Matcha Cafe',
  slug: 'test-matcha-cafe',
  displayScore: 8.5,
  latitude: 43.6532,
  longitude: -79.3832,
  link: 'https://maps.google.com',
  address: '123 Test St',
  quickNote: 'Great matcha',
  city: 'toronto',
}

describe('createMatchaMarker', () => {
  it.each([
    ['default', { isSelected: false, isVisited: false }, 'bg-matcha-500', false, false],
    ['selected', { isSelected: true, isVisited: false }, 'bg-matcha-600', true, false],
    ['visited', { isSelected: false, isVisited: true }, 'bg-matcha-400', false, true],
    ['selected wins over visited', { isSelected: true, isVisited: true }, 'bg-matcha-600', true, true],
  ])('%s state', (_, state, bg, pulses, checked) => {
    const html = createMatchaMarker(cafe, state)
    expect(html).toContain(bg)
    expect(html.includes('animate-pulse')).toBe(pulses)
    expect(html.includes('✓')).toBe(checked)
  })

  it.each([
    [9.2, 'from-matcha-600 to-matcha-700'],
    [8.5, 'from-matcha-500 to-matcha-600'],
    [7.5, 'from-matcha-400 to-matcha-500'],
    [6.5, 'from-matcha-300 to-matcha-400'],
  ])('score %s gets tier %s and is shown with one decimal', (score, tier) => {
    const html = createMatchaMarker({ ...cafe, displayScore: score })
    expect(html).toContain(tier)
    expect(html).toContain(score.toFixed(1))
  })

  it('omits the score badge when the cafe has no score', () => {
    expect(createMatchaMarker({ ...cafe, displayScore: null })).not.toContain('from-matcha')
  })

  it('shows the upcoming-event indicator only when flagged', () => {
    expect(createMatchaMarker(cafe, { isSelected: false, isVisited: false, hasUpcomingEvent: true })).toContain('title="Upcoming Event"')
    expect(createMatchaMarker(cafe)).not.toContain('title="Upcoming Event"')
  })
})
