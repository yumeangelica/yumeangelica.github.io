import { mount } from '@vue/test-utils'
import TheSeasonalEffect from '../components/TheSeasonalEffect.vue'

describe('TheSeasonalEffect.vue', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('switches from snow to blossoms at midnight in Gifu and preserves the toggle', async () => {
    const winter = new Date('2026-12-07T00:00:00Z')
    const spring = new Date('2027-03-20T15:00:00Z')
    vi.useFakeTimers()
    vi.setSystemTime(winter)
    const wrapper = mount(TheSeasonalEffect, {
      global: { mocks: { $t: (key: string) => key } },
    })

    try {
      const button = wrapper.get('button')
      expect(button.attributes('aria-label')).toBe('seasonalEffect.snowfall')
      await button.trigger('click')

      await vi.advanceTimersByTimeAsync(spring.getTime() - winter.getTime() - 1)
      expect(button.attributes('aria-label')).toBe('seasonalEffect.snowfall')

      await vi.advanceTimersByTimeAsync(1)
      expect(button.attributes('aria-label')).toBe('seasonalEffect.blossoms')
      expect(button.attributes('aria-pressed')).toBe('false')
      expect(wrapper.find('.seasonal-layer').exists()).toBe(false)

      await button.trigger('click')
      expect(
        wrapper.find('.seasonal-effect--blossoms .seasonal-layer').exists(),
      ).toBe(true)
    } finally {
      wrapper.unmount()
    }
  })

  it('switches the effect and button back to snow on November 1 and repeats in spring', async () => {
    const winterStart = new Date('2027-10-31T22:00:00Z').getTime()
    const nextSpring = new Date('2028-03-20T15:00:00Z').getTime()
    vi.useFakeTimers()
    vi.setSystemTime(winterStart - 1)
    const wrapper = mount(TheSeasonalEffect, {
      global: { mocks: { $t: (key: string) => key } },
    })

    try {
      const button = wrapper.get('button')
      expect(button.text()).toBe('🌸')
      expect(wrapper.findAll('.seasonal-particle')).toHaveLength(24)

      await vi.advanceTimersByTimeAsync(1)
      expect(button.attributes('aria-label')).toBe('seasonalEffect.snowfall')
      expect(button.text()).toBe('❄︎')
      expect(wrapper.classes()).not.toContain('seasonal-effect--blossoms')
      expect(wrapper.findAll('.seasonal-particle')).toHaveLength(96)

      await vi.advanceTimersByTimeAsync(nextSpring - winterStart)
      expect(button.attributes('aria-label')).toBe('seasonalEffect.blossoms')
      expect(button.text()).toBe('🌸')
      expect(wrapper.classes()).toContain('seasonal-effect--blossoms')
    } finally {
      wrapper.unmount()
    }
  })
})
