<script setup>
import StoreList from '@/views/foodStore/component/storeList.vue'
import AddStore from '@/views/foodStore/component/addStore.vue'

import circleMapApi from '@/api/circleMap.js'
import stores from '@/stores/index.js'
import { ref } from 'vue'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
const circleStore = stores.useCircleStore()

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

let storeList = ref([])

// 查询该圈子解锁的地图
const circlMapList = ref([])
const props = {
  label: 'address',
  value: 'id',
}
const circleMapId = ref('')
const getCircleMap = async () => {
  let res = await circleMapApi.getCircleMap(circleStore.checkedCircle?.circleId)
  circlMapList.value = res.data
  circleMapId.value = res.data[0]?.id || ''
  if (res.data[0]) {
    currentCircleMap.value = res.data[0]
  }
}
getCircleMap()

const componentType = ref('storeList')

const clickAddBtn = () => {
  if (!currentCircleMap.value.id && circlMapList.value.length > 0) {
    currentCircleMap.value = circlMapList.value[0]
  }
  componentType.value = 'addStore'
}

const currentCircleMap = ref({})
const getCurrentCircleMap = (id) => {
  let item = circlMapList.value.find((item) => item.id === id)
  currentCircleMap.value = item
  console.log(currentCircleMap.value)
}
const tabChange = (val) => {
  currentCircleMap.value = {}
  getCurrentCircleMap(val)
}
</script>
<template>
  <div class="fs-content flex-column">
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
    <StoreList
      v-if="componentType === 'storeList'"
      :storeList="storeList"
      @clickAddBtn="clickAddBtn"
    />
    <AddStore v-if="componentType === 'addStore'" :currentCircleMap="currentCircleMap" />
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
  overflow: hidden;
}
</style>
