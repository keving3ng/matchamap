import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ComingSoon } from '../ComingSoon'
import { api } from '../../utils/api'

vi.mock('../../utils/api', () => ({ api: { waitlist: { join: vi.fn() } } }))

describe('ComingSoon', () => {
  const onPasswordCorrect = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('VITE_ACCESS_PASSWORD', 'test123')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  const submitEmail = (value: string) => {
    render(<ComingSoon onPasswordCorrect={onPasswordCorrect} />)
    fireEvent.change(screen.getByPlaceholderText('your email'), { target: { value } })
    // fireEvent.submit bypasses native `required`/type=email checks so the component's own validation runs
    fireEvent.submit(screen.getByPlaceholderText('your email').closest('form')!)
  }

  it('joins the waitlist with a valid email and confirms', async () => {
    vi.mocked(api.waitlist.join).mockResolvedValue({} as never)
    submitEmail('test@example.com')
    expect(api.waitlist.join).toHaveBeenCalledWith('test@example.com')
    expect(await screen.findByText("you're in.")).toBeInTheDocument()
  })

  it.each(['', 'not-an-email'])('does not call the API for invalid email %j', (value) => {
    submitEmail(value)
    expect(api.waitlist.join).not.toHaveBeenCalled()
  })

  it('keeps the form usable when the API fails', async () => {
    vi.mocked(api.waitlist.join).mockRejectedValue(new Error('boom'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    submitEmail('test@example.com')
    expect(await screen.findByText('notify me')).not.toBeDisabled()
    expect(screen.queryByText("you're in.")).not.toBeInTheDocument()
  })

  it('disables the form while the request is in flight', async () => {
    vi.mocked(api.waitlist.join).mockReturnValue(new Promise(() => {}))
    submitEmail('test@example.com')
    expect(await screen.findByText('...')).toBeDisabled()
    expect(screen.getByPlaceholderText('your email')).toBeDisabled()
  })

  it.each([
    ['test123', true],
    ['wrong', false],
  ])('password %s unlocks=%s (field cleared when wrong)', async (password, unlocks) => {
    const user = userEvent.setup()
    render(<ComingSoon onPasswordCorrect={onPasswordCorrect} />)

    expect(screen.queryByPlaceholderText('password')).not.toBeInTheDocument()
    await user.click(screen.getByText('🍵'))
    const input = screen.getByPlaceholderText('password')
    await user.type(input, `${password}{enter}`)

    expect(onPasswordCorrect).toHaveBeenCalledTimes(unlocks ? 1 : 0)
    if (!unlocks) expect(input).toHaveValue('')
  })
})
