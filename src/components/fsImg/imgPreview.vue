<script setup>
import { ref, defineProps, onUnmounted } from 'vue'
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
window.addEventListener('wheel', handleWheel, { passive: false })

onUnmounted(() => {
  window.removeEventListener('wheel', handleWheel)
})
</script>
<template>
  <div class="imgPreview">
    <div class="closeBtn" @click="closePreview">
      <el-icon><CloseBold /></el-icon>
    </div>
    <img :style="{ transform: `scale(${scale})` }" :src="imgPath" alt />
  </div>
</template>
<style scoped lang="scss">
.imgPreview {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}
.closeBtn {
  position: absolute;
  top: 10px;
  right: 10px;
  font-size: 20px;
  cursor: pointer;
  color: #fff;
}
</style>
