const tooltipOverflow = {
  mounted(el, binding) {
    const checkOverflow = () => {
      const isOverflow = el.scrollWidth > el.clientWidth
      el.dataset.tooltipVisible = isOverflow
    }

    checkOverflow()

    const resizeObserver = new ResizeObserver(() => {
      checkOverflow()
    })

    resizeObserver.observe(el)

    el._resizeObserver = resizeObserver
  },
  unmounted(el) {
    if (el._resizeObserver) {
      el._resizeObserver.disconnect()
    }
  },
}

export default tooltipOverflow