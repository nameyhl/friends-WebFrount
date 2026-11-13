<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import {
  Search,
  Location,
  Picture,
  Shop,
  Calendar,
  User,
} from '@element-plus/icons-vue'
import stores from '@/stores'
import { searchApi } from '@/api/index.js'
import { useBreakpoint } from '@/composables/useBreakpoint'

const { isMobile } = useBreakpoint()

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const router = useRouter()
const circleStore = stores.useCircleStore()

const TYPE_ICON = {
  point: Location,
  photo: Picture,
  store: Shop,
  activity: Calendar,
  member: User,
}

// 各类结果点击后的跳转页面
const TYPE_ROUTE = {
  point: '/friendsMap',
  photo: '/imgStore',
  store: '/foodStore',
  activity: '/activity',
  member: '/circle',
}

const keyword = ref('')
const loading = ref(false)
const errorMessage = ref('')
const result = ref(null)
const activeType = ref('all')
const inputRef = ref(null)

let debounceTimer = null
let requestSeq = 0

const groups = computed(() => result.value?.groups || [])

// 全部 + 5 类筛选标签
const tabs = computed(() => [
  { key: 'all', label: '全部', total: result.value?.total || 0 },
  ...groups.value.map((group) => ({
    key: group.key,
    label: group.label,
    total: group.total,
  })),
])

// 全部模式下只展示有结果的类型，单类模式只看当前类型
const visibleGroups = computed(() => {
  if (activeType.value === 'all') {
    return groups.value.filter((group) => group.total > 0)
  }
  return groups.value.filter((group) => group.key === activeType.value)
})

const activeTypeLabel = computed(() => {
  const tab = tabs.value.find((item) => item.key === activeType.value)
  return tab?.label || ''
})

const hasKeyword = computed(() => Boolean(keyword.value.trim()))
const isEmpty = computed(
  () => Boolean(result.value) && !loading.value && result.value.total === 0,
)

const resetResult = () => {
  result.value = null
  errorMessage.value = ''
  activeType.value = 'all'
  loading.value = false
}

const clearKeyword = () => {
  keyword.value = ''
  clearTimeout(debounceTimer)
  requestSeq += 1
  resetResult()
}

const doSearch = async () => {
  const text = keyword.value.trim()
  if (!text) {
    resetResult()
    return
  }
  const seq = ++requestSeq
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await searchApi.search(text)
    if (seq !== requestSeq) return
    result.value = res.data || { keyword: text, total: 0, groups: [] }
  } catch (error) {
    if (seq !== requestSeq) return
    result.value = null
    errorMessage.value = error?.message || '搜索失败，请稍后重试'
  } finally {
    if (seq === requestSeq) {
      loading.value = false
    }
  }
}

const handleInput = () => {
  clearTimeout(debounceTimer)
  if (!hasKeyword.value) {
    requestSeq += 1
    resetResult()
    return
  }
  debounceTimer = setTimeout(doSearch, 300)
}

const handleEnter = () => {
  clearTimeout(debounceTimer)
  doSearch()
}

// 点击结果直达具体内容：按类型携带深链参数
const handleResultClick = (groupKey, item) => {
  visible.value = false
  const path = TYPE_ROUTE[groupKey]
  if (!path) return
  const query = {}
  if (groupKey === 'point') {
    query.pointId = item.id
  } else if (groupKey === 'photo') {
    query.circleMapId = item.circleMapId
    query.photoId = item.id
  } else if (groupKey === 'store') {
    query.circleMapId = item.circleMapId
    query.storeId = item.id
  } else if (groupKey === 'activity') {
    query.activityId = item.id
  } else if (groupKey === 'member') {
    const circle = circleStore.checkedCircle
    if (circle?.id || circle?.circleId) {
      query.circleId = String(circle.id || circle.circleId)
    }
    query.userId = item.id
  }
  router.push({ path, query })
}

const formatTime = (value) => {
  if (!value) return ''
  const date = dayjs(value)
  return date.isValid() ? date.format('MM-DD HH:mm') : ''
}

// 打开时聚焦输入框，已有词则按当前圈子重新搜索
watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      nextTick(() => inputRef.value?.focus())
      if (hasKeyword.value) {
        doSearch()
      }
    } else {
      clearTimeout(debounceTimer)
      requestSeq += 1
      keyword.value = ''
      resetResult()
    }
  },
)

// 切换圈子：关闭弹窗并清空关键词与结果，避免展示上一个圈子的数据
watch(
  () => circleStore.checkedCircle?.circleId,
  () => {
    clearTimeout(debounceTimer)
    requestSeq += 1
    keyword.value = ''
    resetResult()
    if (visible.value) {
      visible.value = false
    }
  },
)
</script>

<template>
  <el-dialog
    v-model="visible"
    width="640px"
    :fullscreen="isMobile"
    class="global-search-dialog"
    :show-close="false"
    append-to-body
  >
    <div class="search-bar">
      <el-icon class="search-icon"><Search /></el-icon>
      <input
        ref="inputRef"
        v-model="keyword"
        class="search-input"
        placeholder="搜索当前圈子的地点、照片、店铺、活动、成员"
        @input="handleInput"
        @keyup.enter="handleEnter"
      />
      <button v-if="hasKeyword" class="clear-btn" type="button" @click="clearKeyword">
        清空
      </button>
    </div>

    <div v-if="result" class="search-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="search-tab"
        :class="{ active: activeType === tab.key }"
        @click="activeType = tab.key"
      >
        {{ tab.label }}
        <em>{{ tab.total }}</em>
      </button>
    </div>

    <div v-loading="loading" class="search-body">
      <div v-if="!hasKeyword" class="search-hint">
        <el-icon><Search /></el-icon>
        <p>输入关键词，搜索当前圈子里的老友记</p>
        <span>地点名称、照片描述、收藏店铺、活动与成员都会一起找</span>
      </div>

      <div v-else-if="errorMessage" class="search-empty">
        <p>{{ errorMessage }}</p>
      </div>

      <template v-else-if="result">
        <div v-if="result.total === 0" class="search-empty">
          <p>没有找到与「{{ result.keyword }}」相关的内容</p>
          <span>换个关键词试试，或确认当前圈子里是否已记录</span>
        </div>

        <template v-else>
          <section
            v-for="group in visibleGroups"
            :key="group.key"
            class="result-group"
          >
            <div class="group-head">
              <span class="group-title">{{ group.label }}</span>
              <span class="group-total">{{ group.total }} 条</span>
            </div>

            <div v-if="group.total === 0" class="group-empty">
              {{ activeTypeLabel }}暂无匹配结果
            </div>

            <button
              v-for="item in group.list"
              :key="`${group.key}-${item.id}`"
              type="button"
              class="result-item"
              @click="handleResultClick(group.key, item)"
            >
              <span v-if="group.key === 'photo'" class="result-thumb">
                <img v-if="item.thumbPath" :src="item.thumbPath" alt="" loading="lazy" />
                <el-icon v-else><Picture /></el-icon>
              </span>
              <span v-else-if="group.key === 'member'" class="result-avatar">
                <img v-if="item.avatar" :src="item.avatar" alt="" loading="lazy" />
                <template v-else>{{ (item.title || '友').slice(0, 1) }}</template>
              </span>
              <span v-else class="result-icon">
                <el-icon><component :is="TYPE_ICON[group.key]" /></el-icon>
              </span>

              <span class="result-main">
                <span class="result-title">{{ item.title }}</span>
                <span v-if="item.subtitle" class="result-sub">{{ item.subtitle }}</span>
              </span>

              <span v-if="group.key === 'activity'" class="result-extra">
                {{ formatTime(item.startTime) }}
              </span>
            </button>
          </section>
        </template>
      </template>
    </div>
  </el-dialog>
</template>

<style scoped lang="scss">
.global-search-dialog :deep(.el-dialog__header) {
  display: none;
}

.global-search-dialog :deep(.el-dialog__body) {
  padding: 18px 20px 20px;
}

.search-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background-color: #fff;
  transition: border-color 0.18s ease;

  &:focus-within {
    border-color: var(--accent);
  }
}

.search-icon {
  color: var(--ink-3);
  font-size: 17px;
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  background-color: transparent;
  font-size: 14px;
  color: var(--ink);
  font-family: inherit;

  &::placeholder {
    color: var(--ink-3);
  }
}

.clear-btn {
  border: none;
  padding: 0;
  font-size: 12px;
  color: var(--ink-3);
  background-color: transparent;
  cursor: pointer;

  &:hover {
    color: var(--accent);
  }
}

.search-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.search-tab {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background-color: #fff;
  font-size: 12px;
  color: var(--ink-2);
  cursor: pointer;
  transition: 0.18s;

  em {
    font-style: normal;
    font-size: 11px;
    color: var(--ink-3);
  }

  &.active {
    border-color: var(--accent);
    color: #fff8f0;
    background-color: var(--accent);

    em {
      color: rgba(255, 248, 240, 0.85);
    }
  }
}

.search-body {
  margin-top: 14px;
  max-height: 60vh;
  overflow-y: auto;
  min-height: 180px;
}

.search-hint,
.search-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 180px;
  text-align: center;
  color: var(--ink-3);

  .el-icon {
    font-size: 26px;
    color: var(--ink-3);
  }

  p {
    margin: 0;
    font-size: 14px;
    color: var(--ink-2);
  }

  span {
    font-size: 12px;
    color: var(--ink-3);
  }
}

.result-group + .result-group {
  margin-top: 16px;
}

.group-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 0 4px 6px;
}

.group-title {
  font-family: var(--display);
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.group-total {
  font-size: 11px;
  color: var(--ink-3);
}

.group-empty {
  padding: 14px 4px;
  font-size: 12px;
  color: var(--ink-3);
}

.result-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 10px;
  border: none;
  border-radius: 12px;
  background-color: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease;

  &:hover {
    background-color: var(--accent-soft);
  }
}

.result-icon,
.result-thumb,
.result-avatar {
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: var(--accent-deep);
  background-color: var(--accent-soft);

  .el-icon {
    font-size: 18px;
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.result-avatar {
  border-radius: 50%;
  font-size: 13px;
  font-weight: 700;
  color: #fff8f0;
  background: linear-gradient(135deg, var(--accent), var(--gold));
}

.result-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.result-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.result-sub {
  font-size: 12px;
  color: var(--ink-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.result-extra {
  flex: none;
  font-size: 11px;
  color: var(--ink-3);
}
</style>
