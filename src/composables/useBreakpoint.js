import { computed, readonly, ref } from 'vue'

const MOBILE = '(max-width: 767.98px)'
const TABLET = '(min-width: 768px) and (max-width: 1023.98px)'
const RAIL = '(min-width: 1024px) and (max-width: 1199.98px)'
const TOUCH = '(hover: none) and (pointer: coarse)'

const isMobile = ref(false)
const isTablet = ref(false)
const isRail = ref(false)
const isTouch = ref(false)
let inited = false

function bind(mql, target) {
  target.value = mql.matches
  const handler = (event) => {
    target.value = event.matches
  }
  if (mql.addEventListener) {
    mql.addEventListener('change', handler)
  } else {
    mql.addListener(handler)
  }
}

export function initBreakpoint() {
  if (inited || typeof window === 'undefined') return
  inited = true
  bind(window.matchMedia(MOBILE), isMobile)
  bind(window.matchMedia(TABLET), isTablet)
  bind(window.matchMedia(RAIL), isRail)
  bind(window.matchMedia(TOUCH), isTouch)
}

export function useBreakpoint() {
  initBreakpoint()
  return {
    isMobile: readonly(isMobile),
    isTablet: readonly(isTablet),
    isRail: readonly(isRail),
    isTouch: readonly(isTouch),
    isCompact: computed(() => isMobile.value || isTablet.value),
    isDesktop: computed(() => !isMobile.value && !isTablet.value),
  }
}
