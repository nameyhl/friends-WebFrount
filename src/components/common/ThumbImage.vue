<script setup>
import { ref, watch } from 'vue'
import { PictureRounded } from '@element-plus/icons-vue'

const props = defineProps({
  thumb: { type: String, default: '' },
  path: { type: String, default: '' },
  alt: { type: String, default: '' },
  ratio: { type: String, default: '1 / 1' },
})

const src = ref(props.thumb || props.path)
const broke = ref(false)

watch(
  () => [props.thumb, props.path],
  () => {
    src.value = props.thumb || props.path
    broke.value = false
  },
)

// 缩略图挂了退化原图；原图也挂了显示占位
function onError() {
  if (src.value !== props.path && props.path) {
    src.value = props.path
    return
  }
  broke.value = true
}
</script>

<template>
  <div class="thumb-box" :style="{ aspectRatio: ratio }">
    <img v-if="!broke" :src="src" :alt="alt" loading="lazy" decoding="async" @error="onError" />
    <div v-else class="thumb-broken" role="img" :aria-label="alt || '图片加载失败'">
      <el-icon><PictureRounded /></el-icon>
    </div>
  </div>
</template>

<style scoped>
.thumb-box {
  width: 100%;
  overflow: hidden;
  background: var(--el-fill-color-light);
  border-radius: 12px;
}
.thumb-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.thumb-broken {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  color: var(--ink-3);
  font-size: 20px;
  background: var(--paper);
}
</style>
