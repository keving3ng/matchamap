import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AlertDialog } from '../AlertDialog'

describe('AlertDialog', () => {
  it('calls primary and secondary actions', async () => {
    const user = userEvent.setup()
    const primary = vi.fn()
    const secondary = vi.fn()
    render(
      <AlertDialog
        title="Pick"
        message="Choose"
        primaryAction={{ label: 'OK', onClick: primary }}
        secondaryAction={{ label: 'Cancel', onClick: secondary }}
      />
    )
    await user.click(screen.getByRole('button', { name: 'OK' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(primary).toHaveBeenCalledOnce()
    expect(secondary).toHaveBeenCalledOnce()
  })

  it('renders no buttons when no actions are given', () => {
    render(<AlertDialog title="Hi" message="Only text" />)
    expect(screen.getByText('Only text')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
