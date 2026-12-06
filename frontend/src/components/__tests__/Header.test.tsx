import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Header } from '../Header'
import { COPY } from '../../constants/copy'

const mockNavigate = vi.fn()
let pathname = '/'
let flags: Record<string, boolean> = {}
const auth = { isAuthenticated: false, logout: vi.fn() }

vi.mock('react-router', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname }),
}))
vi.mock('../../hooks/useFeatureToggle', () => ({
  useFeatureToggle: (flag: string) => flags[flag] ?? false,
}))
vi.mock('../../stores/authStore', () => ({ useAuthStore: () => auth }))

const setReferrer = (value: string) =>
  Object.defineProperty(document, 'referrer', { value, configurable: true })

// The menu toggle has no label; it is the last button in the header.
const openMenu = async () => {
  const buttons = screen.getAllByRole('button')
  await userEvent.click(buttons[buttons.length - 1])
}

describe('Header', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pathname = '/'
    auth.isAuthenticated = false
    setReferrer('')
    flags = {
      ENABLE_MENU: true,
      ENABLE_ADMIN_PANEL: true,
      ENABLE_USER_ACCOUNTS: true,
      ENABLE_CONTACT: true,
      ENABLE_ABOUT: true,
    }
  })

  it('shows the back button only on cafe detail pages', () => {
    const { rerender } = render(<Header />)
    expect(screen.queryByLabelText(COPY.map.backToMap)).not.toBeInTheDocument()

    pathname = '/cafe/test-cafe'
    rerender(<Header />)
    expect(screen.getByLabelText(COPY.map.backToMap)).toBeInTheDocument()
  })

  it.each([
    [`${window.location.origin}/`, '/'],
    ['https://google.com', -1],
  ])('back button with referrer %s navigates to %s', async (referrer, target) => {
    pathname = '/cafe/test-cafe'
    setReferrer(referrer)
    render(<Header />)
    await userEvent.click(screen.getByLabelText(COPY.map.backToMap))
    expect(mockNavigate).toHaveBeenCalledWith(target)
  })

  it('logo navigates home', async () => {
    render(<Header />)
    await userEvent.click(screen.getByText('🍵'))
    expect(mockNavigate).toHaveBeenCalledWith('/')
  })

  it.each([
    [COPY.menu.signIn, '/login'],
    [COPY.menu.about, '/about'],
    [COPY.menu.contact, '/contact'],
  ])('menu item %s navigates to %s and closes the menu', async (label, path) => {
    render(<Header />)
    await openMenu()
    await userEvent.click(screen.getByText(label))
    expect(mockNavigate).toHaveBeenCalledWith(path)
    expect(screen.queryByText(label)).not.toBeInTheDocument()
  })

  it('signed-in users can sign out from the menu', async () => {
    auth.isAuthenticated = true
    render(<Header />)
    await openMenu()
    expect(screen.queryByText(COPY.menu.signIn)).not.toBeInTheDocument()
    await userEvent.click(screen.getByText(COPY.menu.signOut))
    expect(auth.logout).toHaveBeenCalled()
    expect(mockNavigate).toHaveBeenCalledWith('/')
  })

  it('closes the menu on outside click', async () => {
    render(<Header />)
    await openMenu()
    expect(screen.getByText(COPY.menu.about)).toBeInTheDocument()
    await userEvent.click(document.body)
    expect(screen.queryByText(COPY.menu.about)).not.toBeInTheDocument()
  })

  it('with the menu disabled, shows inline About and Admin links instead', async () => {
    flags.ENABLE_MENU = false
    const { rerender } = render(<Header />)
    await userEvent.click(screen.getByRole('button', { name: 'About' }))
    expect(mockNavigate).toHaveBeenCalledWith('/about')
    await userEvent.click(screen.getByRole('button', { name: 'Admin' }))
    expect(mockNavigate).toHaveBeenCalledWith('/login')

    auth.isAuthenticated = true
    rerender(<Header />)
    expect(screen.queryByRole('button', { name: 'Admin' })).not.toBeInTheDocument()
  })
})
