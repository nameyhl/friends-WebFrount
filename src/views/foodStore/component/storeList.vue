<script setup>
import { ref, watch } from 'vue'
import { Search, Plus } from '@element-plus/icons-vue'
import StoreCard from '@/views/foodStore/component/storeCard.vue'
import storeApi from '@/api/store.js'
import stores from '@/stores'
import DesktopOnlyTip from '@/components/DesktopOnlyTip.vue'
import { useDesktopOnly } from '@/composables/useDesktopOnly'

const storeStore = stores.useStoreStore()

const {
  open: l3Open,
  feature: l3Feature,
  guard: guardL3,
  proceed: l3Proceed,
} = useDesktopOnly()

const searchForm = ref({
  nameName: '',
})

const submitSearchForm = () => {
  console.log(searchForm.value)
}
const resetSearchForm = () => {
  searchForm.value.nameName = ''
  submitSearchForm()
}

const clickAddBtn = () => {
  guardL3('新增店铺', () => {
    storeStore.setStoreType('addStore')
  })
}

const clickVoteBtn = () => {
  storeStore.setStoreType('foodVote')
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
      <el-input
        v-model="searchForm.nameName"
        class="searchInput"
        placeholder="搜索店铺名称"
        clearable
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-button @click="submitSearchForm">查询</el-button>
      <el-button text @click="resetSearchForm">重置</el-button>
      <div class="spacer"></div>
      <el-button @click="clickVoteBtn">约饭投票</el-button>
      <el-button type="primary" :icon="Plus" @click="clickAddBtn">新增店铺</el-button>
    </div>
    <div class="list-content flex-1">
      <StoreCard :storeList="storeList" />
    </div>

    <DesktopOnlyTip v-model="l3Open" :feature="l3Feature" @continue="l3Proceed" />
  </div>
</template>
<style scoped lang="scss">
.storeList {
  height: 100%;
  overflow: hidden;
}

.listHeader {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 0 16px;
  flex-shrink: 0;
}

.searchInput {
  width: 220px;
}

.spacer {
  flex: 1;
}

.list-content {
  overflow-y: auto;
  padding-right: 4px;
}
</style>
