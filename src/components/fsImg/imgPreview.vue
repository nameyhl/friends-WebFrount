<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { CloseBold } from '@element-plus/icons-vue'
defineProps({
  imgPath: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['close'])

const closePreview = () => {
  emit('close')
}
const scale = ref(1)
const translateX = ref(0)
const translateY = ref(0)

// 缩放限制
const minScale = 0.5
const maxScale = 2
const handleZoomLimit = (dir) => {
  if (dir === 'in') {
    if (scale.value <= minScale) {
      return
    }
    scale.value -= 0.1
  } else if (dir === 'out') {
    if (scale.value >= maxScale) {
      return
    }
    scale.value += 0.1
  }
}

const handleWheel = (e) => {
  e.preventDefault()
  handleZoomLimit(e.deltaY > 0 ? 'in' : 'out')
}

// 鼠标拖动平移
let isDragging = false
let startX = 0
let startY = 0
let startTranslateX = 0
let startTranslateY = 0

const handleMouseDown = (e) => {
  isDragging = true
  startX = e.clientX
  startY = e.clientY
  startTranslateX = translateX.value
  startTranslateY = translateY.value
  e.preventDefault()
}

const handleMouseMove = (e) => {
  if (!isDragging) return
  translateX.value = startTranslateX + (e.clientX - startX)
  translateY.value = startTranslateY + (e.clientY - startY)
}

const handleMouseUp = () => {
  isDragging = false
}

const handleKeydown = (e) => {
  if (e.key === 'Escape') {
    closePreview()
  }
}

onMounted(() => {
  window.addEventListener('wheel', handleWheel, { passive: false })
  window.addEventListener('mousemove', handleMouseMove)
  window.addEventListener('mouseup', handleMouseUp)
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('wheel', handleWheel)
  window.removeEventListener('mousemove', handleMouseMove)
  window.removeEventListener('mouseup', handleMouseUp)
  window.removeEventListener('keydown', handleKeydown)
})
</script>
<template>
  <div class="imgPreview">
    <div class="previewMask" @click="closePreview"></div>
    <div class="closeBtn" @click.stop="closePreview">
      <el-icon><CloseBold /></el-icon>
    </div>
    <img
      @mousedown="handleMouseDown"
      :style="{
        transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
        cursor: isDragging ? 'grabbing' : 'grab',
      }"
      :src="imgPath"
      alt
    />
  </div>
</template>
<style scoped lang="scss">
.imgPreview {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  height: 100dvh;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}
.previewMask {
  position: absolute;
  inset: 0;
  background-color: rgba(28, 23, 19, 0.78);
  backdrop-filter: blur(6px);
  cursor: zoom-out;
}
.closeBtn {
  position: absolute;
  top: 22px;
  right: 22px;
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  font-size: 18px;
  color: #fff6ec;
  cursor: pointer;
  background-color: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.26);
  border-radius: 50%;
  backdrop-filter: blur(4px);
  transition: 0.18s;
  z-index: 2;

  &:hover {
    background-color: var(--accent);
    border-color: var(--accent);
  }
}
img {
  position: relative;
  z-index: 1;
  max-width: 90%;
  max-height: 90%;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
  border-radius: 10px;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.4);
}

@include mobile {
  img {
    max-width: 100%;
    max-height: 100%;
    border-radius: 0;
    box-shadow: none;
  }

  .closeBtn {
    top: calc(10px + env(safe-area-inset-top));
    right: 10px;
    width: 38px;
    height: 38px;
  }
}
</style>
