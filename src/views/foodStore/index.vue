<script setup>
import StoreList from '@/views/foodStore/component/storeList.vue'
import AddStore from '@/views/foodStore/component/addStore.vue'
import StoreDetial from '@/views/foodStore/component/storeDetial.vue'

import circleMapApi from '@/api/circleMap.js'
import stores from '@/stores/index.js'
import { onUnmounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
const circleStore = stores.useCircleStore()
const storeStore = stores.useStoreStore()

const scrollContainer = ref(null)

const scrollStep = 200

const scrollLeft = () => {
  if (scrollContainer.value) {
    scrollContainer.value.scrollBy({
      left: -scrollStep,
      behavior: 'smooth',
    })
  }
}

const scrollRight = () => {
  if (scrollContainer.value) {
    scrollContainer.value.scrollBy({
      left: scrollStep,
      behavior: 'smooth',
    })
  }
}

const circlMapList = ref([])
const props = {
  label: 'address',
  value: 'id',
}
const circleMapId = ref('')
const isLoading = ref(true)

const getCircleMap = async () => {
  isLoading.value = true
  try {
    let res = await circleMapApi.getCircleMap(circleStore.checkedCircle?.circleId)
    circlMapList.value = res.data
    circleMapId.value = res.data[0]?.id || ''
    if (res.data[0]) {
      storeStore.setCurrentCircleMap(res.data[0])
    }
  } catch (err) {
    console.error('获取圈子地图失败:', err)
  } finally {
    isLoading.value = false
  }
}

getCircleMap()

const componentType = ref(storeStore.storeType)

watch(
  () => storeStore.storeType,
  (newType) => {
    componentType.value = newType
  },
)

const getCurrentCircleMap = (id) => {
  let item = circlMapList.value.find((item) => item.id === id)
  if (item) {
    storeStore.setCurrentCircleMap(item)
  }
}

const tabChange = (val) => {
  getCurrentCircleMap(val)
}

// 销毁时
onUnmounted(() => {
  storeStore.setStoreType('storeList')
})
</script>
<template>
  <div class="fs-content" v-loading="isLoading">
    <el-empty v-if="!isLoading && circlMapList.length === 0" description="暂无未点亮地图" />
    <div v-else-if="circlMapList.length > 0" class="storeContent flex-column">
      <div v-if="componentType === 'storeList'" class="food-header">
        <div class="header-left" @click="scrollLeft">
          <el-icon><ArrowLeft /></el-icon>
        </div>
        <div class="header-center" ref="scrollContainer">
          <el-segmented
            v-model="circleMapId"
            :options="circlMapList"
            :props="props"
            @change="tabChange"
          />
        </div>
        <div class="header-right" @click="scrollRight">
          <el-icon><ArrowRight /></el-icon>
        </div>
      </div>

      <StoreList v-if="componentType === 'storeList'" :storeList="storeStore.storeList" />
      <AddStore
        v-if="componentType === 'addStore'"
        :currentCircleMap="storeStore.currentCircleMap"
      />
      <StoreDetial v-if="componentType === 'storeDetail'" :storeDetail="storeStore.checkStore" />
    </div>
  </div>
</template>
<style scoped lang="scss">
.footStore {
  height: 100%;
}
.food-header {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #e4e7ed;
}
.header-center {
  flex: 1;
  overflow-x: auto;
  white-space: nowrap;

  &::-webkit-scrollbar {
    display: none;
  }

  -ms-overflow-style: none;
  scrollbar-width: none;
}
.header-left,
.header-right {
  cursor: pointer;
  width: 40px;
  text-align: center;
}

.storeContent {
  display: flex;
  height: 100%;
  overflow: hidden;
}
</style>
