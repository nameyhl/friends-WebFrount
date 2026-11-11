<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import circleMapApi from '@/api/circleMap'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue', 'go-light'])

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const year = ref(dayjs().year())
const loading = ref(false)
const posterLoading = ref(false)
const error = ref('')
const report = ref(null)
const posterUrl = ref('')
const posterHeight = ref(0)

const isEmpty = computed(() => {
  if (!report.value) return false
  const data = report.value
  return !data.pointCount && !data.photoCount && !data.activityCount && !data.storeCount
})

const statItems = computed(() => {
  const data = report.value || {}
  return [
    { key: 'point', label: '点亮地点', value: data.pointCount || 0, unit: '个' },
    { key: 'photo', label: '足迹照片', value: data.photoCount || 0, unit: '张' },
    { key: 'activity', label: '一起活动', value: data.activityCount || 0, unit: '场' },
    { key: 'store', label: '收藏店铺', value: data.storeCount || 0, unit: '家' },
    { key: 'city', label: '最常出现', value: data.topCity || '—', unit: '' },
    { key: 'month', label: '最活跃月份', value: data.topMonth ? `${data.topMonth} 月` : '—', unit: '' },
  ]
})

const loadReport = async () => {
  loading.value = true
  error.value = ''
  posterUrl.value = ''
  try {
    const res = await circleMapApi.getFootprintReport({ year: year.value })
    report.value = res.data || {}
  } catch (err) {
    report.value = null
    error.value = err?.message || '报告加载失败'
  } finally {
    loading.value = false
  }
}

const goLight = () => {
  visible.value = false
  emit('go-light')
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      year.value = dayjs().year()
      loadReport()
    }
  },
)

const generatePoster = async () => {
  if (!report.value) return
  posterLoading.value = true
  try {
    const res = await circleMapApi.getFootprintPoster({ year: year.value })
    const data = res.data || {}
    if (!data.image) throw new Error('长图生成失败')
    posterUrl.value = data.image
    posterHeight.value = Number(data.height) || 2000
  } catch (err) {
    ElMessage.error(err?.message || '长图生成失败')
  } finally {
    posterLoading.value = false
  }
}

const downloadPoster = () => {
  if (!posterUrl.value) return
  const link = document.createElement('a')
  link.href = posterUrl.value
  link.download = `足迹报告-${report.value?.year || year.value}.png`
  link.click()
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="`${year} 年度足迹报告`"
    width="600px"
    class="footprint-dialog"
    :close-on-click-modal="false"
  >
    <div v-loading="loading" class="report-body">
      <template v-if="report && !error">
        <template v-if="isEmpty">
          <div class="report-empty">
            <p>今年还没有留下足迹</p>
            <span>点亮第一个地点、上传第一张照片，明年就能回看这一年的故事。</span>
            <el-button type="primary" @click="goLight">去点亮</el-button>
          </div>
        </template>

        <template v-else>
          <div class="report-stats">
            <div v-for="item in statItems" :key="item.key" class="report-stat">
              <div class="value">{{ item.value }}<i v-if="item.unit">{{ item.unit }}</i></div>
              <div class="label">{{ item.label }}</div>
            </div>
          </div>

          <div class="report-photos">
            <div class="section-title">这一年的画面</div>
            <div v-if="report.photos?.length" class="photo-grid">
              <img
                v-for="(photo, index) in report.photos.slice(0, 9)"
                :key="`${photo.path}-${index}`"
                :src="photo.thumbPath || photo.path"
                alt=""
                loading="lazy"
              />
            </div>
            <p v-else class="photos-empty">这一年还没有留下照片</p>
          </div>

          <div class="report-stores">
            <div class="section-title">去过的店铺</div>
            <ul v-if="report.stores?.length" class="store-list">
              <li v-for="store in report.stores" :key="store.id">
                <span class="store-name">{{ store.name }}</span>
                <span class="store-address">{{ store.address }}</span>
              </li>
            </ul>
            <p v-else class="photos-empty">这一年还没有收藏店铺</p>
          </div>

          <div class="poster-actions">
            <el-button :loading="posterLoading" @click="generatePoster">生成长图</el-button>
            <el-button v-if="posterUrl" type="primary" @click="downloadPoster">保存长图</el-button>
          </div>

          <div v-if="posterUrl" class="poster-preview">
            <img :src="posterUrl" :style="{ aspectRatio: `750 / ${posterHeight}` }" alt="足迹报告长图" />
          </div>
        </template>
      </template>

      <div v-else-if="error" class="report-error">
        <p>{{ error }}</p>
        <el-button text type="primary" @click="loadReport">重试</el-button>
      </div>
    </div>
  </el-dialog>
</template>

<style lang="scss">
/* el-dialog 通过 teleport 挂到 body，scoped 选择器无法命中，需用全局类 */
.footprint-dialog {
  display: flex;
  flex-direction: column;
  height: 80vh;
  max-height: 80vh;
  max-width: 92vw;
  /* 覆盖 Element Plus 默认 15vh 上边距，避免 15vh + 80vh 撑出页面滚动 */
  --el-dialog-margin-top: 8vh;

  .el-dialog__header,
  .el-dialog__footer {
    flex: none;
  }

  /* 固定弹窗高度，内容超出时只在弹窗体内部滚动 */
  .el-dialog__body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
}
</style>

<style scoped lang="scss">
:deep(.el-dialog__body) {
  padding-top: 8px;
}

.report-body {
  min-height: 160px;
}

.report-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.report-stat {
  padding: 14px 16px;
  background: #faf6ef;
  border: 1px solid #e8dfd2;
  border-radius: 12px;

  .value {
    font-family: 'Noto Serif SC', serif;
    font-size: 26px;
    font-weight: 700;
    color: #2b2622;
    word-break: break-all;

    i {
      margin-left: 3px;
      font-size: 13px;
      font-style: normal;
      font-weight: 400;
      color: #a79a8b;
    }
  }

  .label {
    margin-top: 4px;
    font-size: 13px;
    color: #a79a8b;
  }
}

.section-title {
  margin-bottom: 10px;
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  font-weight: 700;
  color: #2b2622;
}

.photo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;

  img {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    background: #f2ece3;
    border-radius: 8px;
  }
}

.photos-empty {
  margin: 0;
  font-size: 13px;
  color: #a79a8b;
}

.report-stores {
  margin-top: 20px;
}

.store-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    font-size: 13px;
    background: #faf6ef;
    border: 1px solid #e8dfd2;
    border-radius: 8px;
  }

  .store-name {
    min-width: 0;
    overflow: hidden;
    font-weight: 600;
    color: #2b2622;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .store-address {
    flex: none;
    max-width: 55%;
    overflow: hidden;
    color: #a79a8b;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.poster-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin: 20px 0 0;
}

.poster-preview {
  margin-top: 16px;
  border: 1px solid #e8dfd2;
  border-radius: 10px;

  img {
    display: block;
    width: 100%;
    height: auto;
  }
}

.report-empty {
  padding: 36px 12px;
  text-align: center;

  p {
    margin: 0 0 10px;
    font-family: 'Noto Serif SC', serif;
    font-size: 18px;
    font-weight: 700;
    color: #2b2622;
  }

  span {
    display: block;
    margin-bottom: 18px;
    font-size: 13px;
    line-height: 1.7;
    color: #a79a8b;
  }
}

.report-error {
  padding: 32px 0;
  font-size: 13px;
  color: #b8502a;
  text-align: center;
}
</style>
