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

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true, capture: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll, { capture: true })
  if (scrollTimer) {
    clearTimeout(scrollTimer)
  }
})
</script>

<template>
  <RouterView />
</template>

<style scoped></style>
