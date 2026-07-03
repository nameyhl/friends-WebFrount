<script setup>
import axios from 'axios'
import { ref, onMounted, onUnmounted, toRefs } from 'vue'
import StoreCard from './storeCard.vue'

const props = defineProps({
  currentCircleMap: {
    type: Object,
    default: () => {},
  },
})

const { currentCircleMap } = toRefs(props)
console.log(currentCircleMap)

const nearFoodList = ref([])
const page = ref(1)
const isLoading = ref(false)
const scrollContainer = ref(null)

const getNearFood = async (data, isAppend = false) => {
  if (isLoading.value) return

  console.log(currentCircleMap.value, currentCircleMap.value)

  isLoading.value = true
  try {
    const res = await axios.get('/map/place/around', {
      params: {
        location: currentCircleMap.value.latitude + ',' + currentCircleMap.value.longitude,
        key: '1d22e7c706e1d3add607182da25530a1',
        radius: 30000,
        extensions: 'all',
        offset: 30,
        page: page.value,
        keywords: data,
      },
    })

    if (isAppend) {
      nearFoodList.value = [...nearFoodList.value, ...res.data.pois]
    } else {
      nearFoodList.value = res.data.pois
    }
    console.log(res.data)
    let resCount = res.data.count || 0
    console.log(resCount, res.data.pois.length)

    if (resCount == 0 || resCount == res.data.pois.length) {
      count.value = 0
    } else {
      count.value = resCount
    }
    console.log(count.value)
  } finally {
    isLoading.value = false
  }
}

const form = ref({
  name: '',
})

const formRef = ref(null)

const submitForm = async () => {
  console.log(form.value)
  page.value = 1
  nearFoodList.value = []
  await getNearFood(form.value.name)
}

const resetForm = () => {
  formRef.value.resetFields()
}

const count = ref('0')
const handleScroll = () => {
  const container = scrollContainer.value
  if (!container || isLoading.value) return

  const { scrollTop, scrollHeight, clientHeight } = container
  if (scrollHeight - scrollTop - clientHeight < 100) {
    page.value++
    count.value != 0 && getNearFood(form.value.name, true)
  }
}

onMounted(() => {
  getNearFood('')
  if (scrollContainer.value) {
    scrollContainer.value.addEventListener('scroll', handleScroll)
  }
})

onUnmounted(() => {
  if (scrollContainer.value) {
    scrollContainer.value.removeEventListener('scroll', handleScroll)
  }
})
</script>
<template>
  <div class="addStore flex-column">
    <div class="add-header">
      <el-form :model="form" ref="formRef" :inline="true">
        <el-form-item label="店铺名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入店铺名称" />
        </el-form-item>
        <el-form-item>
          <el-space>
            <el-button type="primary" @click="submitForm"> 提交 </el-button>
            <el-button type="info" @click="resetForm"> 重置 </el-button>
          </el-space>
        </el-form-item>
      </el-form>
    </div>
    <div class="add-content flex-1" ref="scrollContainer">
      <StoreCard :storeList="nearFoodList" />
      <div class="noData" v-if="count == 0">没有数据了</div>
      <div class="loading" v-else-if="isLoading">加载中...</div>
    </div>
  </div>
</template>
<style scoped lang="scss">
.addStore {
  padding: 10px;
  height: 100%;
  overflow: hidden;
  flex: 1;
}
.add-content {
  overflow: auto;
  position: relative;
}
.noData {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
}
.loading {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
}
</style>
