import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { isCurrentlyOpen, formatHoursCompact } from '../hoursFormatter'

// Google Maps format: ["Monday: ...", ...]; Monday's hours vary, the rest are fixed.
const weekWithMonday = (mondayHours: string): string =>
  JSON.stringify(
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day, i) =>
      `${day}: ${i === 0 ? mondayHours : '9:00 AM – 5:00 PM'}`
    )
  )

// 2024-01-01 is a Monday
const monday = (time: string) => new Date(`2024-01-01T${time}:00`)

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('isCurrentlyOpen', () => {
  it.each([
    // 12-hour conversion (regression: 12 PM / 12 AM were mis-parsed)
    ['12:00 PM – 10:30 PM', '18:30', true],
    ['12:00 AM – 2:00 AM', '01:00', true],
    ['1:00 PM – 10:00 PM', '18:30', true],
    ['12:00 PM – 10:30 PM', '11:00', false],
    ['12:00 PM – 10:30 PM', '23:00', false],
    // dash variants: en-dash, em-dash, hyphen, minus sign
    ['9:00 AM – 5:00 PM', '14:00', true],
    ['9:00 AM — 5:00 PM', '14:00', true],
    ['9:00 AM - 5:00 PM', '14:00', true],
    ['9:00 AM − 5:00 PM', '14:00', true],
    // ranges spanning midnight
    ['10:00 PM – 2:00 AM', '01:00', true],
    ['10:00 PM – 2:00 AM', '23:00', true],
    ['10:00 PM – 2:00 AM', '03:00', false],
    // multiple ranges
    ['9:00 AM – 11:00 AM, 5:00 PM – 10:00 PM', '10:00', true],
    ['9:00 AM – 11:00 AM, 5:00 PM – 10:00 PM', '19:00', true],
    ['9:00 AM – 11:00 AM, 5:00 PM – 10:00 PM', '13:00', false],
    // closed / unparseable
    ['Closed', '12:00', false],
    ['invalid time format', '12:00', false],
    ['9:00 AM to 5:00 PM', '12:00', false],
  ])('"%s" at %s -> %s', (hours, time, expected) => {
    vi.setSystemTime(monday(time))
    expect(isCurrentlyOpen(weekWithMonday(hours))).toBe(expected)
  })

  it.each([null, undefined, '', 'invalid json'])('returns null for missing or invalid data (%s)', (input) => {
    expect(isCurrentlyOpen(input)).toBeNull()
  })
})

describe('formatHoursCompact', () => {
  const week = [
    'Monday: 9:00 AM – 5:00 PM',
    'Tuesday: 9:00 AM – 5:00 PM',
    'Wednesday: 9:00 AM – 5:00 PM',
    'Thursday: 9:00 AM – 5:00 PM',
    'Friday: 9:00 AM – 5:00 PM',
    'Saturday: 10:00 AM – 4:00 PM',
    'Sunday: Closed',
  ]

  it.each([
    ['2024-01-01T12:00:00', 'Monday: 9:00 AM – 5:00 PM'],
    ['2024-01-07T12:00:00', 'Sunday: Closed'],
  ])("picks today's line (%s)", (now, todayHours) => {
    vi.setSystemTime(new Date(now))
    expect(formatHoursCompact(JSON.stringify(week))).toEqual({ todayHours, allHours: week })
  })

  it.each([null, undefined, 'invalid json', '[]'])('returns null for %s', (input) => {
    expect(formatHoursCompact(input)).toBeNull()
  })
})
