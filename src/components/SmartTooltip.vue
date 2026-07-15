<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({
  content: {
    type: String,
    default: '',
  },
  placement: {
    type: String,
    default: 'top',
  },
})

const isOverflow = ref(false)
const contentRef = ref(null)

const checkOverflow = () => {
  if (contentRef.value) {
    isOverflow.value = contentRef.value.scrollWidth > contentRef.value.clientWidth
  }
}

onMounted(() => {
  checkOverflow()
  window.addEventListener('resize', checkOverflow)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkOverflow)
})

watch(
  () => props.content,
  () => {
    checkOverflow()
  }
)
</script>
<template>
  <el-tooltip
    :content="content"
    :placement="placement"
    effect="dark"
    :disabled="!isOverflow"
  >
    <span ref="contentRef" class="smart-tooltip-content">{{ content }}</span>
  </el-tooltip>
</template>
<style scoped lang="scss">
.smart-tooltip-content {
  display: inline-block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}
</style>