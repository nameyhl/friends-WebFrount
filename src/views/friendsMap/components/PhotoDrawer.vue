<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import dayjs from 'dayjs'
import fileApi from '@/api/file.js'
import ImgPreview from '@/components/fsImg/imgPreview.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'

const PAGE_SIZE = 20

const { isMobile } = useBreakpoint()

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  // { entry: 'city' | 'street' | 'point', city, district, township, street, circleMapId, label }
  scope: {
    type: Object,
    default: () => ({}),
  },
  // [{ key, label, city, district, township }]
  streetOptions: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['update:modelValue', 'go-light'])

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const entry = computed(() => props.scope?.entry || 'city')
const lockStreet = computed(() => entry.value === 'street' || entry.value === 'point')

const filters = ref({ streetKey: '', dateRange: [] })
const items = ref([])
const cursor = ref(null)
const hasMore = ref(true)
const loading = ref(false)
const error = ref(null)
const previewPath = ref('')
const listRef = ref(null)
const sentinel = ref(null)

let reqSeq = 0
let observer = null

// 街道下拉：同城重名街道补区名前缀，避免选错
const cityStreetOptions = computed(() => {
  const city = props.scope?.city
  const list = props.streetOptions.filter((item) => !city || item.city === city)
  const counter = {}
  list.forEach((item) => {
    counter[item.label] = (counter[item.label] || 0) + 1
  })
  return list.map((item) => ({
    ...item,
    displayLabel: counter[item.label] > 1 ? `${item.district || ''} · ${item.label}` : item.label,
  }))
})

const selectedStreet = computed(() => {
  if (!filters.value.streetKey) return null
  return props.streetOptions.find((item) => item.key === filters.value.streetKey) || null
})

const scopeStreetLabel = computed(() => {
  if (props.scope?.street) return props.scope.street
  return `${props.scope?.district || ''}${props.scope?.township || ''}` || '未标注街道'
})

const isFiltered = computed(
  () =>
    entry.value !== 'point' &&
    (Boolean(filters.value.streetKey) || (filters.value.dateRange?.length === 2)),
)

const title = computed(() => {
  if (entry.value === 'point') return props.scope?.label || props.scope?.address || '查看图片'
  if (entry.value === 'street') return `${scopeStreetLabel.value} · ${items.value.length} 张`
  const street = selectedStreet.value
  return `${props.scope?.city || ''} · ${street ? street.label : '全部街道'}`
})

// 相邻归并：后端已按 createdAt DESC、id DESC 返回，前端不重排
const groups = computed(() => {
  const out = []
  for (const item of items.value) {
    const date = dayjs(item.createdAt).format('YYYY-MM-DD')
    const street = item.township || item.district || '未标注街道'
    const last = out[out.length - 1]
    if (last && last.date === date && last.street === street) {
      last.items.push(item)
    } else {
      out.push({ date, street, items: [item] })
    }
  }
  return out
})

const buildQuery = (cursorValue) => {
  const query = { limit: PAGE_SIZE }
  const street = selectedStreet.value

  if (entry.value === 'point') {
    query.scope = 'point'
    query.circleMapId = props.scope?.circleMapId
  } else if (entry.value === 'street' || street) {
    query.scope = 'street'
    query.city = street ? street.city : props.scope?.city
    query.district = street ? street.district : props.scope?.district || ''
    query.township = street ? street.township : props.scope?.township || ''
  } else {
    query.scope = 'city'
    query.city = props.scope?.city
  }

  if (filters.value.dateRange?.length === 2) {
    query.startTime = dayjs(filters.value.dateRange[0]).format('YYYY-MM-DD 00:00:00')
    query.endTime = dayjs(filters.value.dateRange[1]).format('YYYY-MM-DD 23:59:59')
  }
  if (cursorValue) query.cursor = cursorValue
  return query
}

const load = async (reset = false) => {
  if (!props.modelValue || loading.value) return
  if (!reset && !hasMore.value) return

  const seq = ++reqSeq
  loading.value = true
  error.value = null
  try {
    const res = await fileApi.getScopedPictures(buildQuery(reset ? null : cursor.value))
    if (seq !== reqSeq) return
    const page = res.data || {}
    if (reset) {
      items.value = []
      cursor.value = null
    }
    const existed = new Set(items.value.map((item) => item.id))
    // 只做追加与去重，保证滚动过程中不重复、不丢失、不改变已渲染顺序
    items.value = [...items.value, ...(page.items || []).filter((item) => !existed.has(item.id))]
    cursor.value = page.nextCursor || null
    hasMore.value = Boolean(page.hasMore)
  } catch (err) {
    if (seq !== reqSeq) return
    // 40004：筛选条件已变化，游标失效 → 自动重置一次并静默吞掉
    if (err?.code === 40004 && !reset) {
      loading.value = false
      return load(true)
    }
    error.value = err
  } finally {
    if (seq === reqSeq) loading.value = false
  }
}

const resetState = () => {
  reqSeq += 1
  items.value = []
  cursor.value = null
  hasMore.value = true
  loading.value = false
  error.value = null
  previewPath.value = ''
}

const initFilters = () => {
  if (entry.value === 'street') {
    const matched = props.streetOptions.find(
      (item) =>
        item.city === props.scope?.city &&
        (item.township || '') === (props.scope?.township || '') &&
        (item.district || '') === (props.scope?.district || ''),
    )
    filters.value = { streetKey: matched?.key || '', dateRange: [] }
  } else {
    filters.value = { streetKey: '', dateRange: [] }
  }
}

const handleFilterChange = () => {
  load(true)
}

const clearFilters = () => {
  filters.value = { streetKey: '', dateRange: [] }
  load(true)
}

const setupObserver = () => {
  nextTick(() => {
    observer?.disconnect()
    if (!sentinel.value) return
    observer = new IntersectionObserver(
      ([entryItem]) => {
        if (entryItem.isIntersecting && hasMore.value && !loading.value && !error.value) {
          load()
        }
      },
      { root: listRef.value || null, rootMargin: '200px' },
    )
    observer.observe(sentinel.value)
  })
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      resetState()
      initFilters()
      load(true)
      setupObserver()
    } else {
      observer?.disconnect()
      observer = null
      resetState()
    }
  },
)

const handleGoLight = () => {
  visible.value = false
  emit('go-light')
}

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <el-drawer
    v-model="visible"
    :title="title"
    :direction="isMobile ? 'btt' : 'rtl'"
    :size="isMobile ? '82%' : '480px'"
    :close-on-click-modal="false"
    class="photo-drawer"
  >
    <div class="photo-filter-bar">
      <el-select
        v-if="!lockStreet && entry === 'city'"
        v-model="filters.streetKey"
        class="street-select"
        placeholder="全部街道"
        @change="handleFilterChange"
      >
        <el-option label="全部街道" value="" />
        <el-option
          v-for="option in cityStreetOptions"
          :key="option.key"
          :label="option.displayLabel"
          :value="option.key"
        />
      </el-select>
      <div v-else-if="entry !== 'point'" class="street-locked">{{ scopeStreetLabel }}</div>
      <el-date-picker
        v-model="filters.dateRange"
        class="date-range"
        type="daterange"
        value-format="YYYY-MM-DD"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        @change="handleFilterChange"
      />
    </div>

    <div ref="listRef" class="photo-list" v-loading="loading">
      <template v-for="group in groups" :key="`${group.date}-${group.street}`">
        <div class="photo-group-title">{{ group.date }} · {{ group.street }}</div>
        <div class="photo-grid">
          <div
            v-for="item in group.items"
            :key="item.id"
            class="photo-item"
            @click="previewPath = item.path"
          >
            <img :src="item.thumbPath || item.path" alt="" loading="lazy" />
          </div>
        </div>
      </template>

      <div v-if="!groups.length && !loading && !error" class="photo-empty">
        <template v-if="isFiltered">
          <p>这个筛选下没有照片</p>
          <el-button text type="primary" @click="clearFilters">清除筛选</el-button>
        </template>
        <template v-else>
          <p>这里还没有照片</p>
          <span>点亮一个地点，把第一张照片放进这条街</span>
          <el-button type="primary" class="empty-btn" @click="handleGoLight">去点亮</el-button>
        </template>
      </div>

      <div v-if="error" class="photo-error">
        <span>加载失败</span>
        <el-button text type="primary" @click="load()">重试</el-button>
      </div>

      <div ref="sentinel" class="photo-sentinel"></div>
    </div>

    <ImgPreview v-if="previewPath" :imgPath="previewPath" @close="previewPath = ''" />
  </el-drawer>
</template>

<style scoped lang="scss">
:deep(.el-drawer__body) {
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}

:deep(.el-overlay) {
  pointer-events: none;
  background-color: rgba(0, 0, 0, 0);
}

:deep(.el-drawer) {
  pointer-events: auto;
}

.photo-filter-bar {
  display: flex;
  flex: none;
  gap: 10px;
  align-items: center;
  padding: 14px 20px;
  border-bottom: 1px solid #e8dfd2;
}

.street-select {
  flex: 1;
  min-width: 120px;
}

.street-locked {
  flex: none;
  max-width: 140px;
  overflow: hidden;
  font-size: 13px;
  color: #6b6157;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.date-range {
  flex: 1;
  min-width: 210px;
}

.photo-list {
  flex: 1;
  padding: 16px 20px 28px;
  overflow-y: auto;
}

.photo-group-title {
  margin: 6px 0 10px;
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  font-weight: 700;
  color: #2b2622;
}

.photo-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 18px;
}

.photo-item {
  overflow: hidden;
  cursor: zoom-in;
  background: #f2ece3;
  border-radius: 8px;
  aspect-ratio: 1;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.2s;
  }

  &:hover img {
    transform: scale(1.04);
  }
}

.photo-empty {
  padding: 56px 12px;
  color: #a79a8b;
  text-align: center;

  p {
    margin: 0 0 8px;
    font-size: 14px;
    color: #6b6157;
  }

  span {
    font-size: 12px;
  }

  .empty-btn {
    display: block;
    margin: 16px auto 0;
  }
}

.photo-error {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  padding: 16px 0;
  font-size: 13px;
  color: #b8502a;
}

.photo-sentinel {
  height: 1px;
}

@include mobile {
  .photo-filter-bar {
    flex-wrap: wrap;
    gap: 8px;
    padding: 12px 14px;
  }

  .street-select,
  .date-range {
    flex: 1 1 100%;
    width: 100%;
    min-width: 0;
  }

  .photo-list {
    padding: 12px 14px 24px;
  }

  .photo-grid {
    gap: 6px;
  }

  .photo-empty {
    padding: 40px 12px;
  }
}
</style>
