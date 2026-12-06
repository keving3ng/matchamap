import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AdminWrapper } from '../AdminWrapper'

const adminStore = {
  adminModeActive: false,
  environment: 'dev' as 'dev' | 'prod',
  setEnvironment: vi.fn(),
  setFeatureOverride: vi.fn(),
  featureOverrides: {} as Record<string, boolean>,
}
const authStore = {
  isAuthenticated: false,
  user: null as { username: string; role: string } | null,
  logout: vi.fn(),
}
let currentEnv = 'dev'
const mockNavigate = vi.fn()

vi.mock('../../stores/adminStore', () => ({ useAdminStore: () => adminStore }))
vi.mock('../../stores/authStore', () => ({ useAuthStore: () => authStore }))
vi.mock('../../hooks/useFeatureToggle', () => ({ getCurrentEnvironment: () => currentEnv }))
vi.mock('react-router', () => ({ useNavigate: () => mockNavigate }))

const renderWrapper = () =>
  render(
    <AdminWrapper>
      <div>App Content</div>
    </AdminWrapper>
  )

const login = (role: string) => {
  authStore.isAuthenticated = true
  authStore.user = { username: 'kev', role }
}

describe('AdminWrapper', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    currentEnv = 'dev'
    Object.assign(adminStore, { adminModeActive: false, environment: 'dev', featureOverrides: {} })
    Object.assign(authStore, { isAuthenticated: false, user: null })
  })

  it.each([
    { name: 'prod, anonymous', env: 'production', adminMode: true, role: null, banner: false },
    { name: 'dev, admin mode off', env: 'dev', adminMode: false, role: null, banner: false },
    { name: 'dev, admin mode on', env: 'dev', adminMode: true, role: null, banner: true },
    { name: 'prod, signed-in non-admin', env: 'production', adminMode: false, role: 'user', banner: false },
    { name: 'prod, signed-in admin', env: 'production', adminMode: false, role: 'admin', banner: true },
  ])('$name → banner=$banner', ({ env, adminMode, role, banner }) => {
    currentEnv = env
    adminStore.adminModeActive = adminMode
    if (role) login(role)

    renderWrapper()

    expect(screen.getByText('App Content')).toBeInTheDocument()
    expect(!!screen.queryByText('Admin Panel')).toBe(banner)
  })

  it('Admin Panel enables the admin flags and navigates to /admin', async () => {
    login('admin')
    renderWrapper()
    await userEvent.click(screen.getByText('Admin Panel'))
    expect(adminStore.setFeatureOverride).toHaveBeenCalledWith('ENABLE_ADMIN_PANEL', true)
    expect(adminStore.setFeatureOverride).toHaveBeenCalledWith('ENABLE_MENU', true)
    expect(mockNavigate).toHaveBeenCalledWith('/admin')
  })

  it('Logout signs the admin out and returns home', async () => {
    login('admin')
    renderWrapper()
    await userEvent.click(screen.getByText('Logout'))
    expect(authStore.logout).toHaveBeenCalled()
    expect(mockNavigate).toHaveBeenCalledWith('/')
  })

  it('in simulated prod mode, Switch to Dev restores dev environment with admin flags', async () => {
    adminStore.adminModeActive = true
    adminStore.environment = 'prod'
    renderWrapper()
    await userEvent.click(screen.getByText('Switch to Dev'))
    expect(adminStore.setEnvironment).toHaveBeenCalledWith('dev')
    expect(adminStore.setFeatureOverride).toHaveBeenCalledWith('ENABLE_ADMIN_PANEL', true)
  })
})
