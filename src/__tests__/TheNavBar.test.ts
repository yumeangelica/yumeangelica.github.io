import { mount } from '@vue/test-utils'
import TheNavBar from 'components/TheNavBar.vue'

describe('TheNavBar.vue', () => {
  const i18nMock = {
    $t: (key: string): string => {
      const messages: Record<string, string> = {
        'nav.ariaLabel': 'Main navigation',
        'nav.skipToContent': 'Skip to content',
        'nav.toggleAriaLabel': 'Toggle navigation',
        'nav.home': 'Home',
        'nav.projects': 'Projects',
        'nav.github': 'GitHub',
        'nav.linkedin': 'LinkedIn',
        'common.externalLinkAriaLabel': '{label} (opens in new tab)',
      }
      return messages[key] || key
    },
    $tm: (key: string): string => key,
  }

  const routerStubs = {
    'router-link': {
      template: '<a @click="$emit(\'click\')"><slot /></a>',
      props: ['to'],
    },
  }

  function createWrapper() {
    return mount(TheNavBar, {
      global: {
        mocks: i18nMock,
        stubs: routerStubs,
      },
    })
  }

  it('renders all navigation links', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('Home')
    expect(wrapper.text()).toContain('Projects')
    expect(wrapper.text()).toContain('GitHub')
    // LinkedIn is hidden for now (SHOW_LINKEDIN in src/socialLinks.ts)
    expect(wrapper.text()).not.toContain('LinkedIn')
  })

  it('renders skip to content link for accessibility', () => {
    const wrapper = createWrapper()
    const skipLink = wrapper.find('a[href="#main-content"]')
    expect(skipLink.exists()).toBe(true)
    expect(skipLink.text()).toBe('Skip to content')
  })

  it('toggles mobile navigation on button click', async () => {
    const wrapper = createWrapper()
    const toggler = wrapper.find('.navbar-toggler')

    expect(wrapper.find('.navbar-collapse').classes()).not.toContain('show')

    await toggler.trigger('click')
    expect(wrapper.find('.navbar-collapse').classes()).toContain('show')

    await toggler.trigger('click')
    expect(wrapper.find('.navbar-collapse').classes()).not.toContain('show')
  })

  it('closes navigation when a link is clicked', async () => {
    const wrapper = createWrapper()
    const toggler = wrapper.find('.navbar-toggler')

    // Open nav
    await toggler.trigger('click')
    expect(wrapper.find('.navbar-collapse').classes()).toContain('show')

    // Click a nav link
    const homeLink = wrapper.findAll('a').find((a) => a.text() === 'Home')
    expect(homeLink).toBeDefined()
    if (!homeLink) throw new Error('Expected the home navigation link')
    await homeLink.trigger('click')

    expect(wrapper.find('.navbar-collapse').classes()).not.toContain('show')
  })

  it('closes navigation on resize when width reaches the 768px desktop breakpoint', async () => {
    vi.useFakeTimers()
    const originalWidth = window.innerWidth
    const wrapper = createWrapper()
    const toggler = wrapper.find('.navbar-toggler')

    await toggler.trigger('click')
    expect(wrapper.find('.navbar-collapse').classes()).toContain('show')

    const originalHandleResize = wrapper.vm.handleResize
    const handleResizeSpy = vi.spyOn(wrapper.vm, 'handleResize')
    window.removeEventListener('resize', originalHandleResize)
    window.addEventListener('resize', wrapper.vm.handleResize, {
      passive: true,
    })

    window.innerWidth = 768
    window.dispatchEvent(new Event('resize'))

    expect(handleResizeSpy).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.navbar-collapse').classes()).toContain('show')

    vi.advanceTimersByTime(100)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.navbar-collapse').classes()).not.toContain('show')

    window.innerWidth = originalWidth
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('closes navigation on Escape key', async () => {
    const wrapper = createWrapper()
    const toggler = wrapper.find('.navbar-toggler')

    await toggler.trigger('click')
    expect(wrapper.find('.navbar-collapse').classes()).toContain('show')

    await wrapper.find('nav').trigger('keydown.esc')
    expect(wrapper.find('.navbar-collapse').classes()).not.toContain('show')
  })

  it('has correct aria-expanded attribute on toggler', async () => {
    const wrapper = createWrapper()
    const toggler = wrapper.find('.navbar-toggler')

    expect(toggler.attributes('aria-expanded')).toBe('false')

    await toggler.trigger('click')
    expect(toggler.attributes('aria-expanded')).toBe('true')
  })

  it('external links open in new tab with noopener', () => {
    const wrapper = createWrapper()
    const externalLinks = wrapper.findAll('a[target="_blank"]')

    // GitHub only while LinkedIn is hidden (SHOW_LINKEDIN in src/socialLinks.ts)
    expect(externalLinks.length).toBe(1)
    externalLinks.forEach((link) => {
      expect(link.attributes('rel')).toBe('noopener')
    })
  })
})
