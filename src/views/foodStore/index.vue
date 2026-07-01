<script setup>
// import axios from 'axios'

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
// // 获取附近的店铺
// const getNearFood = async () => {
//   let res = await axios.get('/map/place/around', {
//     params: {
//       location: '30.665881,104.075287',
//       key: '1d22e7c706e1d3add607182da25530a1',
//       radius: 3000,
//       extensions: 'all',
//       offset: 1,
//       page: 1,
//       keywords: '跷脚牛肉(内姜街73号院店)',
//     },
//   })
//   console.log(res.data)
// }
// getNearFood()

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
}
getCircleMap()
</script>
<template>
  <div class="fs-content">
    <div class="food-header">
      <div class="header-left" @click="scrollLeft">
        <el-icon><ArrowLeft /></el-icon>
      </div>
      <div class="header-center" ref="scrollContainer">
        <el-segmented v-model="circleMapId" :options="circlMapList" :props="props" />
      </div>
      <div class="header-right" @click="scrollRight">
        <el-icon><ArrowRight /></el-icon>
      </div>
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
</style>
