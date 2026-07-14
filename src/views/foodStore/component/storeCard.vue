<script setup>
import stores from '@/stores/index.js'
const storeStore = stores.useStoreStore()
defineProps({
  storeList: {
    type: Array,
    default: () => [],
  },
})

const handleClick = (store) => {
  storeStore.setCheckStore(store)
  storeStore.setStoreType('storeDetail')
}
</script>
<template>
  <div class="store-card-list">
    <el-card v-for="item in storeList" :key="item.id" class="store-card">
      <template #header>
        <div class="card-header">
          <span>{{ item.name }}</span>
        </div>
      </template>
      <img
        :src="JSON.parse(item.photos)[0]?.url"
        width="100%"
        height="200px"
        alt=""
        class="store-photo"
      />
      <template #footer>
        <div class="card-footer">
          <span>{{ item.address }}</span>
        </div>
        <div class="footerButton">
          <el-button type="primary" @click="handleClick(item)">查看详情</el-button>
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
