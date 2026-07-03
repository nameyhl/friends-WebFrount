<script setup>
defineProps({
  storeList: {
    type: Array,
    default: () => [],
  },
})
</script>
<template>
  <div class="store-card-list">
    <el-card v-for="item in storeList" :key="item.id" class="store-card">
      <template #header>
        <div class="card-header">
          <span>{{ item.name }}</span>
        </div>
      </template>
      <img :src="item.photos[0]?.url" width="100%" height="200px" alt="" class="store-photo" />
      <template #footer>
        <div class="card-footer">
          <span>{{ item.address }}</span>
        </div>
        <div class="footerButton">
          <el-button type="primary">查看详情</el-button>
        </div>
      </template>
    </el-card>
  </div>
</template>
<style scoped lang="scss">
.store-card {
  flex: 0 0 calc(25% - 20px);
}
.footerButton {
  text-align: right;
  margin-top: 10px;
}
.store-card-list {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  overflow: auto;
}
</style>
