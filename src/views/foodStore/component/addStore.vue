<script setup>
import axios from 'axios'
import { ref, onMounted, onUnmounted, watch } from 'vue'
import StoreCard from './storeCard.vue'
import { ArrowLeft } from '@element-plus/icons-vue'
import stores from '@/stores/index.js'
const storeStore = stores.useStoreStore()

const props = defineProps({
  currentCircleMap: {
    type: Object,
    default: () => ({}),
  },
})

const nearFoodList = ref([])
const page = ref(1)
const isLoading = ref(false)
const scrollContainer = ref(null)

const getNearFood = async (data, isAppend = false) => {
  if (isLoading.value) return

  isLoading.value = true
  try {
    const res = await axios.get('/map/place/around', {
      params: {
        location: props.currentCircleMap.latitude + ',' + props.currentCircleMap.longitude,
        key: '1d22e7c706e1d3add607182da25530a1',
        radius: 30000,
        extensions: 'all',
        offset: 30,
        page: page.value,
        keywords: data,
      },
    })
    let foodList = res.data.pois.map((item) => {
      return {
        name: item.name,
        location: item.location,
        opentime:
          item.biz_ext.open_time.length > 0
            ? item.biz_ext.open_time.length
            : item.biz_ext.opentime2.length > 0
              ? item.biz_ext.opentime2
              : null,
        rating: item.biz_ext?.rating,
        address: item?.address,
        recommendIndex: null,
        photos: item?.photos ? JSON.stringify(item.photos) : [],
        tags: item?.atag || [],
      }
    })

    if (isAppend) {
      nearFoodList.value = [...nearFoodList.value, ...foodList]
    } else {
      nearFoodList.value = foodList
    }
    let resCount = res.data.count || 0

    if (resCount == 0 || resCount == foodList.length) {
      count.value = 0
    } else {
      count.value = resCount
    }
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
  if (props.currentCircleMap.latitude && props.currentCircleMap.longitude) {
    getNearFood('')
  }
  if (scrollContainer.value) {
    scrollContainer.value.addEventListener('scroll', handleScroll)
  }
})

onUnmounted(() => {
  if (scrollContainer.value) {
    scrollContainer.value.removeEventListener('scroll', handleScroll)
  }
})

watch(
  () => props.currentCircleMap,
  (newMap) => {
    if (newMap.latitude && newMap.longitude) {
      page.value = 1
      nearFoodList.value = []
      getNearFood('')
    }
  },
  { deep: true },
)
const goBack = () => {
  storeStore.setStoreType('storeList')
}
</script>
<template>
  <div class="addStore flex-column">
    <div class="add-header">
      <!-- 返回按钮 -->
      <div class="back-btn" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>返回店铺列表
      </div>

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
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
}
.loading {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
}
.add-header {
  display: flex;
  align-items: center;
  .back-btn {
    margin-bottom: 18px;
    margin-right: 10px;
    border: 1px solid #ccc;
    padding: 5px 10px;
    cursor: pointer;
  }
}
</style>
