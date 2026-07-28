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
    <el-icon style="margin-right: 5px"><DArrowLeft /></el-icon>
    <p>返回上级</p>
  </div>
</template>
<style scoped lang="scss">
.fs-goback {
  width: 120px;
  height: 45px;
  line-height: 45px;
  padding: 0;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  cursor: pointer;
  background-color: var(--el-color-primary);
  color: var(--el-color-primary-light-9);

  &:hover {
    background-color: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
  }
}
</style>
