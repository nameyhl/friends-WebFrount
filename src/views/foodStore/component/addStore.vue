<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import StoreCard from './storeCard.vue'
import circleMapApi from '@/api/circleMap.js'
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
    const location = `${props.currentCircleMap.longitude},${props.currentCircleMap.latitude}`
    const res = await circleMapApi.searchPlace({
      location,
      page: page.value,
      offset: 30,
      keywords: data || '美食',
    })
    const result = res.data || {}
    let foodList = (result.pois || []).map((item) => {
      const biz = item.biz_ext || {}
      return {
        name: item.name,
        location: item.location,
        opentime: biz.open_time || biz.opentime2 || null,
        rating: biz.rating,
        address: item?.address,
        recommendIndex: null,
        photos: Array.isArray(item.photos) ? JSON.stringify(item.photos) : '[]',
        tags: Array.isArray(item.atag) ? item.atag.join(',') : item.atag || '',
      }
    })

    if (isAppend) {
      nearFoodList.value = [...nearFoodList.value, ...foodList]
    } else {
      nearFoodList.value = foodList
    }
    let resCount = result.count || 0

    if (resCount == 0 || resCount == foodList.length) {
      count.value = 0
    } else {
      count.value = resCount
    }
  } catch (error) {
    nearFoodList.value = []
    count.value = 0
    ElMessage.error(error?.message || '店铺查询失败，请检查后端高德 Key 配置')
  } finally {
    isLoading.value = false
  }
}

const form = ref({
  name: '',
})

const submitForm = async () => {
  console.log(form.value)
  page.value = 1
  nearFoodList.value = []
  await getNearFood(form.value.name)
}

const resetForm = () => {
  form.value.name = ''
  submitForm()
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
    <div class="addHeader">
      <button class="backBtn" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>返回店铺列表
      </button>
      <el-input v-model="form.name" class="searchInput" placeholder="搜索附近的店铺" clearable />
      <el-button type="primary" @click="submitForm">搜索</el-button>
      <el-button text @click="resetForm">重置</el-button>
    </div>
    <div class="add-content flex-1" ref="scrollContainer">
      <StoreCard
        v-if="!isLoading || nearFoodList.length"
        :storeList="nearFoodList"
        emptyText="没有找到相关店铺"
      />
      <div class="loading" v-if="isLoading">加载中…</div>
      <div class="noData" v-else-if="nearFoodList.length && count == 0">没有更多了</div>
    </div>
  </div>
</template>
<style scoped lang="scss">
.addStore {
  padding: 0;
  height: 100%;
  overflow: hidden;
  flex: 1;
}
.add-content {
  overflow: auto;
  position: relative;
  padding-right: 4px;
}
.noData {
  padding: 20px 0;
  text-align: center;
  font-size: 13px;
  color: var(--ink-3);
}
.loading {
  padding: 20px 0;
  text-align: center;
  font-size: 13px;
  color: var(--ink-3);
}
.addHeader {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 18px;
  flex-shrink: 0;
}
.backBtn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background-color: #fff;
  color: var(--ink-2);
  font-family: var(--body);
  font-size: 13px;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
}
.searchInput {
  width: 240px;
  margin-left: 6px;
}

@include mobile {
  .searchInput {
    width: 100%;
    margin-left: 0;
  }
}
</style>
