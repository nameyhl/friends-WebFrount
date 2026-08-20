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
  <div class="imgPreview" @mousedown="handleMouseDown">
    <div class="closeBtn" @click.stop="closePreview">
      <el-icon><CloseBold /></el-icon>
    </div>
    <img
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
  display: flex;
  justify-content: center;
  align-items: center;
}
.closeBtn {
  position: absolute;
  top: 10px;
  right: 10px;
  font-size: 20px;
  cursor: pointer;
  color: #fff;
  z-index: 10;
}
img {
  max-width: 90%;
  max-height: 90%;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
}
</style>
