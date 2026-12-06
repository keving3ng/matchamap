import { describe, it, expect, afterEach } from 'vitest'
import { getLocationRequestAdvice, getOptimalGeolocationOptions } from '../deviceDetection'

const UA = {
  iosSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1',
  iosChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/94.0.4606.76 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 11; SM-G991B) AppleWebKit/537.36',
  desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
}

const setUserAgent = (userAgent: string) => {
  Object.defineProperty(navigator, 'userAgent', { value: userAgent, writable: true, configurable: true })
}

describe('deviceDetection', () => {
  const originalUserAgent = navigator.userAgent
  afterEach(() => setUserAgent(originalUserAgent))

  it.each([
    [UA.iosSafari, 'Location Services → Safari'],
    [UA.iosChrome, 'allow location access for your browser app'],
    [UA.android, 'Settings → Apps → [Your Browser] → Permissions → Location'],
    [UA.desktop, 'location services are enabled in your device settings'],
  ])('getLocationRequestAdvice gives platform-specific advice for %s', (ua, expected) => {
    setUserAgent(ua)
    expect(getLocationRequestAdvice()).toContain(expected)
  })

  it.each([
    [UA.iosSafari, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 }],
    [UA.android, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 }],
    [UA.desktop, { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 }],
  ])('getOptimalGeolocationOptions for %s', (ua, expected) => {
    setUserAgent(ua)
    expect(getOptimalGeolocationOptions()).toEqual(expected)
  })
})
