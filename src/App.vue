<script setup>
import { RouterView } from 'vue-router'
import { onMounted, onUnmounted } from 'vue'

let scrollTimer = null

const handleScroll = () => {
  document.documentElement.classList.add('scrolling')
  if (scrollTimer) {
    clearTimeout(scrollTimer)
  }
  scrollTimer = setTimeout(() => {
    document.documentElement.classList.remove('scrolling')
  }, 500)
}

// iOS 键盘弹起 / 地址栏收放时同步可视高度，避免输入框被遮挡
const vv = typeof window !== 'undefined' ? window.visualViewport : null
const syncAppHeight = () => {
  const height = vv?.height || window.innerHeight
  // 仅在键盘弹起（且非双指缩放）时改用可视高度，避免页面缩放导致整体缩小
  const keyboardOpen = (vv?.scale || 1) <= 1.05 && window.innerHeight - height > 120
  document.documentElement.style.setProperty(
    '--app-vh',
    keyboardOpen ? `${height}px` : '100dvh',
  )
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true, capture: true })
  vv?.addEventListener('resize', syncAppHeight)
  syncAppHeight()
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll, { capture: true })
  vv?.removeEventListener('resize', syncAppHeight)
  if (scrollTimer) {
    clearTimeout(scrollTimer)
  }
})
</script>

<template>
  <RouterView />
</template>

<style scoped></style>
