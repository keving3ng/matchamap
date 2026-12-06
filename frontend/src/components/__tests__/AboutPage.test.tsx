import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AboutPage } from '../AboutPage'

describe('AboutPage', () => {
  it.each([
    ['Instagram', 'https://www.instagram.com/vivisual.diary'],
    ['TikTok', 'https://www.tiktok.com/@vivisual.diary'],
  ])('links %s to vivisual.diary in a new tab without opener access', (label, href) => {
    render(<AboutPage />)

    const link = screen.getByRole('link', { name: label })
    expect(link).toHaveAttribute('href', href)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })
})
