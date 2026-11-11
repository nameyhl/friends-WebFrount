<script setup>
import { DArrowLeft } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
const router = useRouter()
const handleBack = () => {
  router.back()
}
</script>
<template>
  <div class="fs-goback" @click="handleBack">
    <el-icon><DArrowLeft /></el-icon>
    <span>返回</span>
  </div>
</template>
<style scoped lang="scss">
.fs-goback {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 16px;
  font-size: 13px;
  color: var(--ink-2);
  background-color: #fff;
  border: 1px solid var(--line);
  border-radius: 10px;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    color: var(--accent);
    border-color: var(--accent);
  }
}
</style>
