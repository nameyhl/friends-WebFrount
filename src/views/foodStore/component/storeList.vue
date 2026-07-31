<script setup>
import { ref, watch } from 'vue'
import StoreCard from '@/views/foodStore/component/storeCard.vue'
import storeApi from '@/api/store.js'
import stores from '@/stores'

const storeStore = stores.useStoreStore()

const searchForm = ref({
  nameName: '',
})
const searchFormRef = ref(null)

const submitSearchForm = () => {
  console.log(searchForm.value)
}
const resetSearchForm = () => {
  searchFormRef.value.resetFields()
}

const clickAddBtn = () => {
  storeStore.setStoreType('addStore')
}

const storeList = ref([])
const isLoading = ref(true)

const getStoreList = async () => {
  isLoading.value = true
  try {
    const res = await storeApi.getStoreList({
      circleMapId: storeStore.currentCircleMap.id,
      page: 1,
      size: 10,
    })
    storeList.value = res.data
    storeStore.setLightStoreList(res.data)
  } catch (err) {
    console.error('获取店铺列表失败:', err)
  } finally {
    isLoading.value = false
  }
}
getStoreList()
watch(
  () => storeStore.currentCircleMap,
  (newMap) => {
    if (newMap.latitude && newMap.longitude) {
      getStoreList()
    }
  },
  { deep: true },
)
</script>
<template>
  <div class="storeList flex-column" v-loading="isLoading">
    <div class="listHeader">
      <el-row gutter="24">
        <el-col :span="12">
          <el-form :model="searchForm" ref="searchFormRef" :inline="true" class="demo-form-inline">
            <el-form-item label="店铺名称" prop="nameName">
              <el-input v-model="searchForm.nameName" placeholder="请输入店铺名称" />
            </el-form-item>
            <el-form-item>
              <el-space>
                <el-button type="primary" @click="submitSearchForm">查询</el-button>
                <el-button type="primary" @click="resetSearchForm">重置</el-button>
              </el-space>
            </el-form-item>
          </el-form>
        </el-col>
        <el-col style="text-align: right" :span="12">
          <el-button type="primary" @click="clickAddBtn">新增店铺</el-button>
        </el-col>
      </el-row>
    </div>
    <div class="list-content flex-1">
      <StoreCard :storeList="storeList" />
    </div>
  </div>
</template>
<style scoped lang="scss">
.storeList {
  height: 100%;
  overflow: hidden;
}
.listHeader {
  height: 50px;
  line-height: 50px;
  padding: 0 10px;
}
.list-content {
  padding: 10px;
  overflow: auto;
}
</style>
