<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight, Check, Search } from '@element-plus/icons-vue'
import circleMapApi from '@/api/circleMap.js'
import circleApi from '@/api/circle.js'
import storeApi from '@/api/store.js'
import stores from '@/stores'

const storeStore = stores.useStoreStore()
const userStore = stores.useUserStore()

/* ==================== 点亮城市 ==================== */
const cityList = ref([])
const cityMapId = ref('')
const cityLoading = ref(false)
const scrollContainer = ref(null)
const scrollStep = 200

const currentCity = computed(() =>
  cityList.value.find((item) => item.id === cityMapId.value),
)

const scrollCities = (direction) => {
  scrollContainer.value?.scrollBy({
    left: direction * scrollStep,
    behavior: 'smooth',
  })
}

const scrollSelectedIntoView = () => {
  const el = scrollContainer.value
  const selected = el?.querySelector('.pill.on')
  if (!el || !selected) return
  const elRect = el.getBoundingClientRect()
  const itemRect = selected.getBoundingClientRect()
  const target = el.scrollLeft + itemRect.left - elRect.left - (el.clientWidth - itemRect.width) / 2
  el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
}

const loadCities = async () => {
  cityLoading.value = true
  try {
    const res = await circleMapApi.getCircleMap()
    cityList.value = res.data || []
    const current =
      cityList.value.find((item) => item.id === storeStore.currentCircleMap?.id)
      || cityList.value[0]
    if (current) {
      cityMapId.value = current.id
      storeStore.setCurrentCircleMap(current)
      await nextTick()
      scrollSelectedIntoView()
    }
  } catch (error) {
    ElMessage.error(error?.message || '获取点亮城市失败')
  } finally {
    cityLoading.value = false
  }
}

const selectCity = (city) => {
  if (cityMapId.value === city.id) return
  cityMapId.value = city.id
  storeStore.setCurrentCircleMap(city)
  selectedStores.value = []
  keywords.value = ''
  nextTick(scrollSelectedIntoView)
  loadPoi(true)
}

/* ==================== 高德店铺筛选 ==================== */
const PAGE_SIZE = 30
const keywords = ref('')
const poiList = ref([])
const poiPage = ref(1)
const poiLoading = ref(false)
const poiHasMore = ref(true)

const parseCover = (photos) => {
  try {
    const list = JSON.parse(photos || '[]')
    const first = list[0]
    if (!first) return ''
    return typeof first === 'string' ? first : first.url || ''
  } catch (error) {
    return ''
  }
}

const loadPoi = async (reset = false) => {
  if (!currentCity.value || poiLoading.value) return
  if (reset) {
    poiPage.value = 1
    poiList.value = []
    poiHasMore.value = true
  }
  if (!poiHasMore.value) return

  poiLoading.value = true
  try {
    const city = currentCity.value
    const res = await circleMapApi.searchPlace({
      location: `${city.longitude},${city.latitude}`,
      page: poiPage.value,
      offset: PAGE_SIZE,
      keywords: keywords.value.trim() || '美食',
    })
    const result = res.data || {}
    const pois = (result.pois || []).map((item) => {
      const biz = item.biz_ext || {}
      return {
        key: `${item.name}-${item.location}`,
        name: item.name,
        location: item.location,
        opentime: biz.open_time || biz.opentime2 || null,
        rating: biz.rating,
        address: item.address,
        photos: Array.isArray(item.photos) ? JSON.stringify(item.photos) : '[]',
        tags: Array.isArray(item.atag) ? item.atag.join(',') : item.atag || '',
      }
    })
    poiList.value = reset ? pois : [...poiList.value, ...pois]
    poiHasMore.value = pois.length >= PAGE_SIZE
    if (pois.length > 0) poiPage.value += 1
    if (!pois.length && !poiList.value.length) {
      ElMessage.info('该城市附近暂时没有搜到美食店铺')
    }
  } catch (error) {
    ElMessage.error(error?.message || '店铺查询失败')
  } finally {
    poiLoading.value = false
  }
}

const onPoiScroll = (event) => {
  const el = event.target
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
    loadPoi(false)
  }
}

const searchPoi = () => loadPoi(true)

const resetSearch = () => {
  keywords.value = ''
  loadPoi(true)
}

/* ==================== 店铺选择 ==================== */
const MAX_OPTIONS = 6
const selectedStores = ref([])

const isSelected = (poi) => selectedStores.value.some((item) => item.key === poi.key)

const toggleSelect = (poi) => {
  if (isSelected(poi)) {
    selectedStores.value = selectedStores.value.filter((item) => item.key !== poi.key)
    return
  }
  if (selectedStores.value.length >= MAX_OPTIONS) {
    ElMessage.warning(`最多选择 ${MAX_OPTIONS} 家店铺`)
    return
  }
  selectedStores.value = [...selectedStores.value, poi]
}

const removeSelected = (poi) => {
  selectedStores.value = selectedStores.value.filter((item) => item.key !== poi.key)
}

/* ==================== 参与人 ==================== */
const memberList = ref([])
const memberLoading = ref(false)

const loadMembers = async () => {
  memberLoading.value = true
  try {
    const res = await circleApi.getCircleUserList()
    memberList.value = (res.data || []).filter(
      (item) => String(item.userId) !== String(userStore.user?.id),
    )
  } catch (error) {
    console.error('获取成员列表失败:', error)
    memberList.value = []
  } finally {
    memberLoading.value = false
  }
}

/* ==================== 发起投票 ==================== */
const submitting = ref(false)
const form = ref({
  title: '',
  deadlineHours: 24,
  participants: [],
})

const submitCreate = async () => {
  if (!cityMapId.value) {
    ElMessage.warning('请选择点亮的城市')
    return
  }
  if (selectedStores.value.length < 2) {
    ElMessage.warning('请至少选择 2 家店铺作为选项')
    return
  }
  if (!form.value.participants.length) {
    ElMessage.warning('请至少选择 1 位参与人')
    return
  }

  submitting.value = true
  try {
    await storeApi.createVote({
      title: form.value.title.trim(),
      deadlineHours: form.value.deadlineHours,
      circleMapId: cityMapId.value,
      stores: selectedStores.value.map((item) => ({
        name: item.name,
        location: item.location,
        address: item.address,
        opentime: item.opentime,
        rating: item.rating,
        photos: item.photos,
        tags: item.tags,
      })),
      participants: form.value.participants,
    })
    ElMessage.success('约饭投票已发起，投票结束后得票最高的店铺将加入收藏')
    storeStore.setStoreType('foodVote')
  } catch (error) {
    ElMessage.error(error?.message || '发起约饭投票失败')
  } finally {
    submitting.value = false
  }
}

const goBack = () => {
  storeStore.setStoreType('foodVote')
}

onMounted(async () => {
  await loadCities()
  loadMembers()
  loadPoi(true)
})
</script>

<template>
  <div class="voteCreate flex-column" v-loading="cityLoading">
    <div class="headRow">
      <button class="backBtn" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>返回投票
      </button>
      <div>
        <div class="pageTitle">发起约饭投票</div>
        <div class="pageSub">选一座点亮的城市，挑 2-6 家店，再叫上参与人</div>
      </div>
      <div class="spacer"></div>
      <div class="mapSwitch" v-if="cityList.length">
        <button v-if="cityList.length > 1" class="switchArrow" @click="scrollCities(-1)">
          <el-icon><ArrowLeft /></el-icon>
        </button>
        <div class="mapPills" ref="scrollContainer">
          <button
            v-for="item in cityList"
            :key="item.id"
            class="pill"
            :class="{ on: cityMapId === item.id }"
            @click="selectCity(item)"
          >
            {{ item.address }}
          </button>
        </div>
        <button v-if="cityList.length > 1" class="switchArrow" @click="scrollCities(1)">
          <el-icon><ArrowRight /></el-icon>
        </button>
      </div>
    </div>

    <div class="createBody flex-1">
      <div class="poiPanel flex-column">
        <div class="poiToolbar">
          <el-input
            v-model="keywords"
            placeholder="搜索美食，如火锅、烧烤"
            clearable
            @keyup.enter="searchPoi"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-button type="primary" @click="searchPoi">搜索</el-button>
          <el-button text @click="resetSearch">重置</el-button>
          <span class="poiCity">{{ currentCity?.address || '' }}</span>
        </div>

        <div class="poiScroll flex-1" v-loading="poiLoading" @scroll="onPoiScroll">
          <div class="poiGrid">
            <div
              v-for="poi in poiList"
              :key="poi.key"
              class="poiCard"
              :class="{ selected: isSelected(poi) }"
              @click="toggleSelect(poi)"
            >
              <div class="poiCover">
                <img v-if="parseCover(poi.photos)" :src="parseCover(poi.photos)" alt="" />
                <span v-else class="poiCoverFallback">{{ poi.name?.slice(0, 1) }}</span>
                <span v-if="isSelected(poi)" class="poiCheck">
                  <el-icon><Check /></el-icon>
                </span>
              </div>
              <div class="poiInfo">
                <div class="poiName">{{ poi.name }}</div>
                <div class="poiMeta">
                  <span v-if="poi.rating" class="poiRating">{{ poi.rating }} 分</span>
                  <span class="poiTags">{{ poi.tags }}</span>
                </div>
                <div class="poiAddress">{{ poi.address || '暂无地址' }}</div>
              </div>
            </div>
          </div>
          <div v-if="!poiLoading && poiList.length === 0" class="poiEmpty">没有搜到店铺，换个关键词试试</div>
          <div v-else-if="poiLoading" class="poiFoot">加载中…</div>
          <div v-else-if="!poiHasMore" class="poiFoot">没有更多了</div>
        </div>
      </div>

      <div class="formPanel">
        <div class="panelTitle">投票设置</div>

        <div class="field">
          <label>投票标题</label>
          <el-input v-model="form.title" maxlength="100" placeholder="今天吃什么" />
        </div>

        <div class="field">
          <label>截止时间</label>
          <el-select v-model="form.deadlineHours" style="width: 100%">
            <el-option :value="6" label="6 小时" />
            <el-option :value="12" label="12 小时" />
            <el-option :value="24" label="24 小时" />
            <el-option :value="48" label="48 小时" />
            <el-option :value="72" label="72 小时" />
          </el-select>
        </div>

        <div class="field">
          <label>店铺选项（{{ selectedStores.length }}/6）</label>
          <div class="selectedBox">
            <span
              v-for="poi in selectedStores"
              :key="poi.key"
              class="selectedChip"
              @click="removeSelected(poi)"
            >
              {{ poi.name }} ×
            </span>
            <span v-if="!selectedStores.length" class="fieldTip">
              从左侧至少选择 2 家店铺
            </span>
          </div>
        </div>

        <div class="field">
          <label>参与人</label>
          <el-select
            v-model="form.participants"
            multiple
            filterable
            :loading="memberLoading"
            placeholder="选择可以投票的圈子成员"
            style="width: 100%"
          >
            <el-option
              v-for="member in memberList"
              :key="member.userId"
              :label="member.nickname || member.username || '成员'"
              :value="member.userId"
            />
          </el-select>
          <div class="fieldTip">只有参与人和发起人可以投票，未投票的参与人进入页面会收到提醒</div>
        </div>

        <div class="fieldTip formFoot">
          投票结束后，得票最高的店铺将加入「收藏店铺」
        </div>

        <el-button
          class="submitBtn"
          type="primary"
          size="large"
          :loading="submitting"
          @click="submitCreate"
        >
          发起约饭投票
        </el-button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.voteCreate {
  height: 100%;
  overflow: hidden;
}

.headRow {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 16px;
  flex-shrink: 0;
}

.backBtn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 14px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background-color: #fff;
  color: var(--ink-2);
  font-size: 13px;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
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
  gap: 6px;
  max-width: 42%;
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

.createBody {
  display: flex;
  gap: 18px;
  min-height: 0;
  overflow: hidden;
}

.poiPanel {
  flex: 1;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: #fff;
  overflow: hidden;
}

.poiToolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  flex-shrink: 0;

  .el-input {
    width: 260px;
  }
}

.poiCity {
  margin-left: auto;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: var(--ink-3);
}

.poiScroll {
  overflow-y: auto;
  padding-right: 4px;
}

.poiGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 14px;
}

.poiCard {
  border: 1px solid var(--line);
  border-radius: 14px;
  background-color: #fff;
  overflow: hidden;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    transform: translateY(-2px);
  }

  &.selected {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px var(--accent-soft);
  }
}

.poiCover {
  position: relative;
  height: 108px;
  overflow: hidden;
  background: linear-gradient(135deg, #f6ede1, #ead9c4);
  display: grid;
  place-items: center;

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 108px;
    object-fit: cover;
    display: block;
  }
}

.poiCoverFallback {
  font-family: var(--display);
  font-size: 30px;
  color: var(--ink-3);
}

.poiCheck {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background-color: var(--accent);
  color: #fff;
  font-size: 13px;
}

.poiInfo {
  padding: 10px 12px 12px;
}

.poiName {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.poiMeta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--ink-3);
  overflow: hidden;
}

.poiRating {
  color: var(--accent-deep);
  font-weight: 600;
}

.poiTags {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.poiAddress {
  margin-top: 6px;
  font-size: 12px;
  color: var(--ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.poiEmpty,
.poiFoot {
  padding: 22px 0;
  text-align: center;
  font-size: 12px;
  color: var(--ink-3);
}

.formPanel {
  width: 320px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: #fff;
  overflow-y: auto;
}

.panelTitle {
  font-family: var(--display);
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
  margin-bottom: 12px;
}

.field {
  margin-bottom: 14px;

  label {
    display: block;
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink-2);
  }
}

.fieldTip {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--ink-3);
}

.selectedBox {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 40px;
  padding: 10px;
  border: 1px dashed var(--line);
  border-radius: 10px;
  background-color: var(--paper, #fbf7f1);
}

.selectedChip {
  padding: 4px 10px;
  border-radius: 999px;
  background-color: var(--accent-soft);
  color: var(--accent-deep);
  font-size: 12px;
  cursor: pointer;
}

.formFoot {
  margin-top: auto;
}

.submitBtn {
  width: 100%;
  margin-top: 12px;
}

@include mobile {
  .headRow {
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 10px;
  }

  .createBody {
    flex-direction: column;
    overflow-y: auto;
  }

  .poiPanel {
    flex: none;
    min-height: 300px;
    padding: 12px;
  }

  .poiToolbar {
    flex-wrap: wrap;
    gap: 8px;
  }

  .poiToolbar .el-input {
    width: 100% !important;
  }

  .poiGrid {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .formPanel {
    width: 100%;
    flex: none;
  }

  .formFoot {
    position: sticky;
    bottom: 0;
    background-color: var(--paper);
    padding-bottom: 8px;
  }
}
</style>
