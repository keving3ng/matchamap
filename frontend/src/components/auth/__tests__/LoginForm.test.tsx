import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useAuthStore } from '../../../stores/authStore'
import { LoginForm } from '../LoginForm'
import { COPY } from '../../../constants/copy'

vi.mock('../../../stores/authStore')

describe('LoginForm', () => {
  const login = vi.fn()
  const clearError = vi.fn()

  const mockStore = (overrides: { isLoading?: boolean; error?: string | null } = {}) =>
    vi.mocked(useAuthStore).mockReturnValue({
      login,
      clearError,
      isLoading: false,
      error: null,
      ...overrides,
    } as unknown as ReturnType<typeof useAuthStore>)

  beforeEach(() => {
    vi.clearAllMocks()
    mockStore()
  })

  const submit = async (email: string, password: string) => {
    const user = userEvent.setup()
    await user.type(screen.getByLabelText(COPY.auth.email), email)
    await user.type(screen.getByLabelText(COPY.auth.password), password)
    await user.click(screen.getByRole('button', { name: COPY.auth.signIn }))
  }

  it('clears old errors, sends trimmed email and unmodified password, then calls onSuccess', async () => {
    const onSuccess = vi.fn()
    login.mockResolvedValue(undefined)
    render(<LoginForm onSuccess={onSuccess} />)

    await submit('  admin@example.com  ', 'p<a>ss "word"')

    expect(clearError).toHaveBeenCalled()
    expect(login).toHaveBeenCalledWith({ email: 'admin@example.com', password: 'p<a>ss "word"' })
    expect(onSuccess).toHaveBeenCalledTimes(1)
  })

  it('does not call onSuccess when login fails', async () => {
    const onSuccess = vi.fn()
    login.mockRejectedValue(new Error('Invalid credentials'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<LoginForm onSuccess={onSuccess} />)

    await submit('a@b.com', 'wrong')

    expect(onSuccess).not.toHaveBeenCalled()
  })

  it('shows the store error', () => {
    mockStore({ error: 'Invalid email or password' })
    render(<LoginForm />)
    expect(screen.getByText('Invalid email or password')).toBeInTheDocument()
  })

  it('disables inputs and submit while loading', () => {
    mockStore({ isLoading: true })
    render(<LoginForm />)
    expect(screen.getByLabelText(COPY.auth.email)).toBeDisabled()
    expect(screen.getByLabelText(COPY.auth.password)).toBeDisabled()
    expect(screen.getByRole('button', { name: COPY.auth.signingIn })).toBeDisabled()
  })

  it('offers switch-to-register only when a handler is given', async () => {
    const { rerender } = render(<LoginForm />)
    expect(screen.queryByText(COPY.auth.dontHaveAccount)).not.toBeInTheDocument()

    const onSwitchToRegister = vi.fn()
    rerender(<LoginForm onSwitchToRegister={onSwitchToRegister} />)
    await userEvent.click(screen.getByText(COPY.auth.dontHaveAccount))
    expect(onSwitchToRegister).toHaveBeenCalled()
    expect(login).not.toHaveBeenCalled()
  })
})
