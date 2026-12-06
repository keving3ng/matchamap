import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useAuthStore } from '../authStore'
import type { User } from '../../../../shared/types'

const mockFetch = vi.fn()
global.fetch = mockFetch

const user: User = {
  id: 1,
  email: 'test@example.com',
  username: 'testuser',
  role: 'user',
  lastActiveAt: null,
  isEmailVerified: true,
  createdAt: '2023-01-01T00:00:00Z',
  updatedAt: '2023-01-01T00:00:00Z',
}

const ok = (body: unknown = {}) => ({ ok: true, json: () => Promise.resolve(body) })
const fail = (body: unknown = {}) => ({ ok: false, json: () => Promise.resolve(body) })
const store = () => useAuthStore.getState()
const loggedIn = () => useAuthStore.setState({ user, isAuthenticated: true })
const credentials = { email: 'test@example.com', password: 'password123' }

const expectLoggedOut = () =>
  expect(store()).toMatchObject({ user: null, isAuthenticated: false, isLoading: false })

describe('authStore', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false, error: null })
    localStorage.clear()
    mockFetch.mockReset()
  })

  describe('login', () => {
    it('authenticates and sends credentials with cookies included', async () => {
      mockFetch.mockResolvedValueOnce(ok({ user }))
      const pending = store().login(credentials)
      expect(store().isLoading).toBe(true)
      await pending

      expect(store()).toMatchObject({ user, isAuthenticated: true, isLoading: false, error: null })
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/auth/login'),
        expect.objectContaining({ method: 'POST', credentials: 'include', body: JSON.stringify(credentials) })
      )
    })

    it.each([
      ['server error message', () => mockFetch.mockResolvedValueOnce(fail({ error: 'Invalid credentials' })), 'Invalid credentials'],
      ['fallback message', () => mockFetch.mockResolvedValueOnce(fail({})), 'Login failed'],
      ['network error', () => mockFetch.mockRejectedValueOnce(new Error('Network error')), 'Network error'],
    ])('on %s: rethrows, stores error and stays logged out', async (_, arrange, message) => {
      arrange()
      await expect(store().login(credentials)).rejects.toThrow(message)
      expectLoggedOut()
      expect(store().error).toBe(message)
    })
  })

  describe('register', () => {
    const data = { email: 'new@example.com', username: 'newuser', password: 'password123' }

    it('logs in automatically after registering', async () => {
      mockFetch.mockResolvedValueOnce(ok()).mockResolvedValueOnce(ok({ user }))
      await store().register(data)

      expect(mockFetch.mock.calls[1][0]).toContain('/api/auth/login')
      expect(mockFetch.mock.calls[1][1].body).toBe(JSON.stringify({ email: data.email, password: data.password }))
      expect(store().isAuthenticated).toBe(true)
    })

    it('stores the error and does not log in on failure', async () => {
      mockFetch.mockResolvedValueOnce(fail({ error: 'Email taken' }))
      await expect(store().register(data)).rejects.toThrow('Email taken')
      expect(mockFetch).toHaveBeenCalledTimes(1)
      expectLoggedOut()
      expect(store().error).toBe('Email taken')
    })
  })

  it('logout clears state and calls the logout endpoint, even if it fails', () => {
    loggedIn()
    mockFetch.mockRejectedValueOnce(new Error('offline'))
    store().logout()

    expectLoggedOut()
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/logout'),
      expect.objectContaining({ method: 'POST', credentials: 'include' })
    )
  })

  it('clearAuth clears state without calling the server', () => {
    loggedIn()
    store().clearAuth()
    expectLoggedOut()
    expect(mockFetch).not.toHaveBeenCalled()
  })

  describe('refreshAccessToken', () => {
    it('returns true and keeps the session when refresh succeeds', async () => {
      loggedIn()
      mockFetch.mockResolvedValueOnce(ok())
      expect(await store().refreshAccessToken()).toBe(true)
      expect(store().isAuthenticated).toBe(true)
    })

    it.each([
      ['rejected', () => mockFetch.mockResolvedValueOnce(fail())],
      ['network error', () => mockFetch.mockRejectedValueOnce(new Error('offline'))],
    ])('returns false and logs out when refresh is %s', async (_, arrange) => {
      loggedIn()
      arrange()
      mockFetch.mockResolvedValueOnce(ok()) // logout call
      expect(await store().refreshAccessToken()).toBe(false)
      expectLoggedOut()
    })
  })

  describe('getCurrentUser', () => {
    it('sets the user from /auth/me', async () => {
      mockFetch.mockResolvedValueOnce(ok({ user }))
      await store().getCurrentUser()
      expect(store()).toMatchObject({ user, isAuthenticated: true })
    })

    it('refreshes the token and retries once when /auth/me fails', async () => {
      mockFetch
        .mockResolvedValueOnce(fail()) // me
        .mockResolvedValueOnce(ok()) // refresh
        .mockResolvedValueOnce(ok({ user })) // me retry
      await store().getCurrentUser()

      expect(mockFetch.mock.calls.map(([url]) => url)).toEqual([
        expect.stringContaining('/api/auth/me'),
        expect.stringContaining('/api/auth/refresh'),
        expect.stringContaining('/api/auth/me'),
      ])
      expect(store().user).toEqual(user)
    })

    it('logs out when /auth/me fails and refresh fails', async () => {
      loggedIn()
      mockFetch.mockResolvedValueOnce(fail()).mockResolvedValueOnce(fail()).mockResolvedValue(ok())
      await store().getCurrentUser()
      expectLoggedOut()
    })
  })

  it('persists only user and isAuthenticated', () => {
    useAuthStore.setState({ user, isAuthenticated: true, isLoading: true, error: 'boom' })
    const stored = JSON.parse(localStorage.getItem('auth-storage')!)
    expect(Object.keys(stored.state).sort()).toEqual(['isAuthenticated', 'user'])
  })
})
