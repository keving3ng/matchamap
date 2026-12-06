import { describe, it, expect, beforeEach } from 'vitest'
import { useAdminStore } from '../adminStore'

const store = () => useAdminStore.getState()

describe('adminStore feature overrides', () => {
  beforeEach(() => {
    useAdminStore.setState({ adminModeActive: false, featureOverrides: {}, environment: 'dev' })
  })

  it('clears a single override without touching the others, and clears all on request', () => {
    store().setFeatureOverride('x', true)
    store().setFeatureOverride('y', false)

    store().clearFeatureOverride('y')
    expect(store().featureOverrides).toEqual({ x: true })

    store().clearAllOverrides()
    expect(store().featureOverrides).toEqual({})
  })

  it('applyEnvironmentSettings replaces existing overrides', () => {
    store().setFeatureOverride('old', true)
    store().applyEnvironmentSettings({ a: true })
    expect(store().featureOverrides).toEqual({ a: true })
  })
})
