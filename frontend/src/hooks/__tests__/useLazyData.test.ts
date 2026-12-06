import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useLazyData } from '../useLazyData'

describe('useLazyData', () => {
  it.each([
    [false, 1],
    [true, 0],
  ])('when isFetched=%s calls fetch %i time(s)', (isFetched, calls) => {
    const fetchFn = vi.fn()
    renderHook(() => useLazyData(fetchFn, isFetched))
    expect(fetchFn).toHaveBeenCalledTimes(calls)
  })

  it('refetches when the cache flag is reset to false, but not on re-render', () => {
    const fetchFn = vi.fn()
    const { rerender } = renderHook(({ isFetched }) => useLazyData(fetchFn, isFetched), {
      initialProps: { isFetched: false },
    })
    rerender({ isFetched: false })
    expect(fetchFn).toHaveBeenCalledTimes(1)

    rerender({ isFetched: true })
    rerender({ isFetched: false })
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['throws', () => { throw new Error('sync') }],
    ['rejects', () => Promise.reject(new Error('async'))],
  ])('logs instead of crashing when fetch %s', async (_, fetchFn) => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useLazyData(fetchFn, false))).not.toThrow()
    await vi.waitFor(() => expect(spy).toHaveBeenCalledWith('Error in lazy data fetch:', expect.any(Error)))
    spy.mockRestore()
  })
})
