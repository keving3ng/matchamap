import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MapPin } from '@/components/icons'
import { PrimaryButton, IconButton } from '../Button'

describe('PrimaryButton', () => {
  it('fires onClick when enabled', async () => {
    const onClick = vi.fn()
    render(<PrimaryButton onClick={onClick}>Click</PrimaryButton>)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Click' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it.each([
    ['disabled', { disabled: true }],
    ['loading', { loading: true }],
  ])('is disabled and ignores clicks when %s', async (_, props) => {
    const onClick = vi.fn()
    render(<PrimaryButton {...props} onClick={onClick}>Go</PrimaryButton>)
    const btn = screen.getByRole('button')
    expect(btn).toBeDisabled()
    await userEvent.setup().click(btn)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('IconButton', () => {
  it('is reachable by its aria-label and clickable', async () => {
    const onClick = vi.fn()
    render(<IconButton icon={MapPin} onClick={onClick} ariaLabel="Pin" />)
    await userEvent.setup().click(screen.getByLabelText('Pin'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('hides the badge while loading', () => {
    render(<IconButton icon={MapPin} badge loading ariaLabel="X" />)
    expect(document.querySelector('.animate-pulse')).not.toBeInTheDocument()
  })
})
