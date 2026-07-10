<script setup>
import { computed } from 'vue'
import { ArrowLeft } from '@element-plus/icons-vue'
import stores from '@/stores/index.js'
const storeStore = stores.useStoreStore()
const storeDetail = computed(() => storeStore.checkStore)

const goBack = () => {
  storeStore.goBack()
}
</script>
<template>
  <div class="store-detail flex-column">
    <div class="detail-header">
      <div class="leftBox">
        <!-- 返回按钮 -->
        <div class="back-btn" @click="goBack">
          <el-icon><ArrowLeft /></el-icon>返回店铺列表
        </div>
      </div>
      <div class="centerBox">
        <span>{{ storeDetail.name }}</span>
      </div>
      <div class="rightBox">
        <el-button type="primary" style="float: right">返回</el-button>
      </div>
    </div>
    <div class="detail-content flex-1"></div>
  </div>
</template>
<style scoped lang="scss">
.store-detail {
  padding: 20px;
  height: 100%;
}
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 40px;
  div {
    flex: 1;
    align-items: center;
  }
}
.back-btn {
  border: 1px solid #ccc;
  padding: 5px 10px;
  cursor: pointer;
  width: 120px;
}
.centerBox {
  text-align: center;
}
</style>
