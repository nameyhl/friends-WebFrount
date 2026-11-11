<script setup>
import StoreList from '@/views/foodStore/component/storeList.vue'
import AddStore from '@/views/foodStore/component/addStore.vue'
import StoreDetial from '@/views/foodStore/component/storeDetial.vue'
import FoodVote from '@/views/foodStore/component/foodVote.vue'
import FoodVoteCreate from '@/views/foodStore/component/foodVoteCreate.vue'

import circleMapApi from '@/api/circleMap.js'
import storeApi from '@/api/store.js'
import { ElNotification } from 'element-plus'
import stores from '@/stores/index.js'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
const circleStore = stores.useCircleStore()
const storeStore = stores.useStoreStore()
const route = useRoute()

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
const circleMapId = ref('')
const isLoading = ref(true)

// 让选中的地址保持可见（横向居中），避免切换视图后地址栏回到最左边
const scrollSelectedIntoView = (behavior = 'smooth') => {
  const el = scrollContainer.value
  const selected = el?.querySelector('.pill.on')
  if (!el || !selected) return
  const elRect = el.getBoundingClientRect()
  const itemRect = selected.getBoundingClientRect()
  const target = el.scrollLeft + itemRect.left - elRect.left - (el.clientWidth - itemRect.width) / 2
  el.scrollTo({ left: Math.max(0, target), behavior })
}

// 点击的地址被裁切时，自动滚动让选中的地址完整可见
const ensureSelectedVisible = () => {
  const el = scrollContainer.value
  const selected = el?.querySelector('.pill.on')
  if (!el || !selected) return
  const elRect = el.getBoundingClientRect()
  const itemRect = selected.getBoundingClientRect()
  if (itemRect.left >= elRect.left && itemRect.right <= elRect.right) return
  scrollSelectedIntoView()
}

const getCircleMap = async () => {
  isLoading.value = true
  try {
    let res = await circleMapApi.getCircleMap()
    const list = res.data || []
    circlMapList.value = list
    // 保留上次选中的地图，找不到时才回退到第一个
    const current =
      list.find((item) => item.id === storeStore.currentCircleMap?.id) || list[0]
    circleMapId.value = current?.id || ''
    if (current) {
      storeStore.setCurrentCircleMap(current)
    }
    await nextTick()
    scrollSelectedIntoView('auto')
  } catch (err) {
    console.error('获取圈子地图失败:', err)
  } finally {
    isLoading.value = false
  }
}

// 搜索结果深链：选中店铺所属地点并直接打开店铺详情
const focusStoreByQuery = async () => {
  const storeId = route.query.storeId
  if (!storeId) return
  const targetMap = circlMapList.value.find(
    (item) => String(item.id) === String(route.query.circleMapId),
  )
  if (targetMap) {
    circleMapId.value = targetMap.id
    storeStore.setCurrentCircleMap(targetMap)
    await nextTick()
    scrollSelectedIntoView('auto')
  }
  const currentCircleMapId = storeStore.currentCircleMap?.id
  if (!currentCircleMapId) return
  try {
    // 先拉全量店铺，保证目标店铺在 lightStoreList 中，详情页才能显示评分与评价
    const res = await storeApi.getStoreList({
      circleMapId: currentCircleMapId,
      page: 1,
      size: 100,
    })
    const list = res.data || []
    storeStore.setLightStoreList(list)
    const target = list.find((item) => String(item.id) === String(storeId))
    if (target) {
      storeStore.setCheckStore(target)
      storeStore.setStoreType('storeDetail')
    }
  } catch (err) {
    console.error('定位店铺失败:', err)
  }
}

const initFoodStore = async () => {
  await getCircleMap()
  await focusStoreByQuery()
}
initFoodStore()

// 同页重复深链（搜索弹窗再次点击店铺）
watch(
  () => route.query.storeId,
  (storeId) => {
    if (storeId) focusStoreByQuery()
  },
)

const componentType = ref(storeStore.storeType)

watch(
  () => storeStore.storeType,
  (newType) => {
    componentType.value = newType
  },
)

// 从详情/投票页返回店铺列表时，恢复选中地址的可见位置
watch(componentType, (type) => {
  if (type === 'storeList') {
    nextTick(() => scrollSelectedIntoView())
  }
})

const getCurrentCircleMap = (id) => {
  let item = circlMapList.value.find((item) => item.id === id)
  if (item) {
    storeStore.setCurrentCircleMap(item)
  }
}

const tabChange = (id) => {
  circleMapId.value = id
  getCurrentCircleMap(id)
  nextTick(() => ensureSelectedVisible())
}

// 参与人进入页面时，提醒还没投的约饭投票
const notifyPendingVotes = async () => {
  try {
    const res = await storeApi.getVoteList({ status: 'open', page: 1, size: 50 })
    const pending = (res.data?.list || []).filter(
      (item) => item.isParticipant && !item.isVoted,
    )
    if (!pending.length) return
    ElNotification({
      title: '约饭投票提醒',
      message:
        pending.length === 1
          ? `「${pending[0].title}」还在等你投票`
          : `你有 ${pending.length} 个约饭投票还没投`,
      type: 'warning',
      duration: 6000,
      onClick: () => storeStore.setStoreType('foodVote'),
    })
  } catch (err) {
    console.error('获取未投票提醒失败:', err)
  }
}

onMounted(notifyPendingVotes)

// 销毁时
onUnmounted(() => {
  storeStore.setStoreType('storeList')
})
</script>
<template>
  <div class="foodView" v-loading="isLoading">
    <el-empty v-if="!isLoading && circlMapList.length === 0" description="暂无未点亮地图" />
    <div v-else-if="circlMapList.length > 0" class="storeContent flex-column">
      <template v-if="componentType === 'storeList'">
        <div class="headRow">
          <div>
            <div class="pageTitle">收藏店铺</div>
            <div class="pageSub">收藏去过的好店，下次不用再纠结</div>
          </div>
          <div class="spacer"></div>
          <div class="mapSwitch">
            <button v-if="circlMapList.length > 1" class="switchArrow" @click="scrollLeft">
              <el-icon><ArrowLeft /></el-icon>
            </button>
            <div class="mapPills" ref="scrollContainer">
              <button
                v-for="item in circlMapList"
                :key="item.id"
                class="pill"
                :class="{ on: circleMapId === item.id }"
                @click="tabChange(item.id)"
              >
                {{ item.address }}
              </button>
            </div>
            <button v-if="circlMapList.length > 1" class="switchArrow" @click="scrollRight">
              <el-icon><ArrowRight /></el-icon>
            </button>
          </div>
        </div>

        <StoreList :storeList="storeStore.storeList" />
      </template>
      <AddStore
        v-if="componentType === 'addStore'"
        :currentCircleMap="storeStore.currentCircleMap"
      />
      <StoreDetial v-if="componentType === 'storeDetail'" :storeDetail="storeStore.checkStore" />
      <FoodVote v-if="componentType === 'foodVote'" />
      <FoodVoteCreate v-if="componentType === 'foodVoteCreate'" />
    </div>
  </div>
</template>
<style scoped lang="scss">
.foodView {
  height: 100%;
  overflow: hidden;
}

.storeContent {
  display: flex;
  height: 100%;
  overflow: hidden;
}

.headRow {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 18px;
  flex-shrink: 0;
}

.pageTitle {
  font-family: var(--display);
  font-size: 24px;
  font-weight: 900;
  letter-spacing: 1px;
  color: var(--ink);
}

.pageSub {
  margin-top: 4px;
  font-size: 13px;
  color: var(--ink-3);
}

.spacer {
  flex: 1;
}

.mapSwitch {
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: 46%;
}

.mapPills {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  white-space: nowrap;
  padding-bottom: 2px;

  &::-webkit-scrollbar {
    display: none;
  }

  -ms-overflow-style: none;
  scrollbar-width: none;
}

.pill {
  flex-shrink: 0;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 7px 16px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background-color: #fff;
  cursor: pointer;
  font-family: var(--body);
  font-size: 13px;
  color: var(--ink-2);
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  &.on {
    background-color: var(--ink);
    border-color: var(--ink);
    color: #fff6ec;
  }
}

.switchArrow {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background-color: #fff;
  color: var(--ink-2);
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    color: var(--accent);
    border-color: var(--accent);
  }
}
</style>
