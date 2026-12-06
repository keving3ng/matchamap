import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ContactPage } from '../ContactPage'
import { COPY } from '../../constants/copy'

const { mockSubmit } = vi.hoisted(() => ({
  mockSubmit: vi.fn(),
}))

vi.mock('../../utils/api', () => ({
  api: {
    contact: {
      submit: mockSubmit,
    },
  },
}))

describe('ContactPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const fillForm = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(screen.getByPlaceholderText(COPY.contact.namePlaceholder), 'John Doe')
    await user.type(screen.getByPlaceholderText(COPY.contact.emailPlaceholder), 'john@example.com')
    await user.selectOptions(screen.getByLabelText(new RegExp(`^${COPY.contact.subjectLabel}$`)), 'general')
    await user.type(screen.getByPlaceholderText(COPY.contact.messagePlaceholder), 'Test message')
  }

  it('submits the form, shows sending state, then success', async () => {
    const user = userEvent.setup()
    let resolveSubmit: (value: { success: boolean }) => void
    mockSubmit.mockReturnValue(new Promise((resolve) => { resolveSubmit = resolve }))

    render(<ContactPage />)
    await fillForm(user)
    await act(async () => {
      await user.click(screen.getByText(COPY.contact.send))
    })

    expect(screen.getByText(COPY.contact.sending)).toBeInTheDocument()
    expect(mockSubmit).toHaveBeenCalledWith({
      name: 'John Doe',
      email: 'john@example.com',
      subject: 'general',
      message: 'Test message',
    })

    await act(async () => {
      resolveSubmit!({ success: true })
    })
    await waitFor(() => {
      expect(screen.getByText(COPY.contact.successTitle)).toBeInTheDocument()
    })
  })

  it('does not submit without a subject', () => {
    render(<ContactPage />)
    fireEvent.submit(screen.getByText(COPY.contact.send).closest('form')!)
    expect(mockSubmit).not.toHaveBeenCalled()
  })

  it('shows an error alert when the API fails', async () => {
    const user = userEvent.setup()
    mockSubmit.mockRejectedValue(new Error('Network error'))

    render(<ContactPage />)
    await fillForm(user)
    await act(async () => {
      await user.click(screen.getByText(COPY.contact.send))
    })

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(COPY.contact.error)
    })
  })
})
