<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Plus, RefreshRight } from '@element-plus/icons-vue'
import { activityApi } from '@/api/index.js'
import ThumbImage from '@/components/common/ThumbImage.vue'
import ImgPreview from '@/components/fsImg/imgPreview.vue'
import { compressToTwo, isSupportedImage } from '@/utils/image.js'
import { formatDate } from '@/utils/dayjs'
import { getPhotoShotTime } from '@/utils/photoTime'

const props = defineProps({
  activityId: {
    type: String,
    default: '',
  },
  canUpload: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['changed', 'update:total'])

const PAGE_SIZE = 20
const MAX_CONCURRENT = 2
const MAX_BYTES = 10 * 1024 * 1024
// 压缩失败时直接传原图的上限（后端单张限制 5MB，留余量）
const RAW_FALLBACK_BYTES = 4 * 1024 * 1024

const photos = ref([])
const total = ref(0)
const hasMore = ref(false)
const nextCursor = ref(null)
const loading = ref(false)
const loadingMore = ref(false)

const previewPath = ref('')
const showPreview = ref(false)

const fileInput = ref(null)
const tasks = ref([])

const pendingCount = computed(
  () => tasks.value.filter((t) => ['queued', 'compressing', 'uploading'].includes(t.status)).length,
)

const unwrap = (res) => {
  if (!res || res.code !== 200) throw res || new Error('请求失败')
  return res.data
}

const altOf = (photo) => (photo.date ? `${photo.date} 的活动照片` : '活动照片')

const setTotal = (value) => {
  total.value = Number(value) || 0
  emit('update:total', total.value)
}

const fetchPhotos = async (reset = false) => {
  if (!props.activityId) return
  const cursor = reset ? null : nextCursor.value
  if (!reset && (!hasMore.value || loadingMore.value)) return
  if (reset) loading.value = true
  else loadingMore.value = true
  try {
    const data = unwrap(
      await activityApi.getActivityPhotos(props.activityId, {
        size: PAGE_SIZE,
        ...(cursor ? { cursor } : {}),
      }),
    )
    const list = data?.list || []
    photos.value = reset ? list : [...photos.value, ...list]
    hasMore.value = !!data?.hasMore
    nextCursor.value = data?.nextCursor || null
    // 首屏用列表长度对齐；总数以详情/上传返回为准
    if (reset && !total.value) setTotal(list.length)
  } catch (err) {
    ElMessage.error(err?.message || '相册加载失败')
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

onMounted(() => fetchPhotos(true))

watch(
  () => props.activityId,
  () => {
    photos.value = []
    nextCursor.value = null
    hasMore.value = false
    setTotal(0)
    fetchPhotos(true)
  },
)

const openPicker = () => {
  if (!props.canUpload) return
  fileInput.value?.click()
}

const onPick = (e) => {
  const files = Array.from(e.target.files || [])
  e.target.value = ''
  const accepted = []
  for (const file of files) {
    if (!isSupportedImage(file)) {
      ElMessage.warning(`仅支持 JPG / PNG 图片：${file.name}`)
      continue
    }
    if (file.size > MAX_BYTES) {
      ElMessage.warning(
        `这张图太大了（${(file.size / 1024 / 1024).toFixed(1)}MB），请换一张或在相册里先裁一下`,
      )
      continue
    }
    accepted.push(file)
  }
  if (!accepted.length) return
  accepted.forEach((file, index) => {
    tasks.value.push({
      id: `${Date.now()}-${index}-${Math.random()}`,
      file,
      name: file.name,
      status: 'queued',
      progress: 0,
      error: '',
    })
  })
  pump()
}

let running = 0

const pump = () => {
  while (running < MAX_CONCURRENT) {
    const task = tasks.value.find((t) => t.status === 'queued')
    if (!task) break
    running++
    runTask(task).finally(() => {
      running--
      pump()
    })
  }
  if (running === 0) summarize()
}

const summarize = () => {
  const busy = tasks.value.some((t) => ['queued', 'compressing', 'uploading'].includes(t.status))
  if (busy) return
  const done = tasks.value.filter((t) => t.status === 'done').length
  const failed = tasks.value.filter((t) => t.status === 'failed').length
  if (!done && !failed) return
  if (failed) {
    ElMessage.warning(`${done} 张成功，${failed} 张失败（可重试）`)
  } else {
    ElMessage.success(`已上传 ${done} 张照片`)
  }
  // 成功的从任务列表移除（已进入九宫格），失败的保留可重试
  tasks.value = tasks.value.filter((t) => t.status === 'failed')
}

const runTask = async (task) => {
  task.status = 'compressing'
  task.error = ''
  task.progress = 0

  // 压缩后的 Blob 会丢失 EXIF，必须在压缩前读取原图的拍摄时间
  const shotTime = await getPhotoShotTime(task.file)
  const payload = await compressToTwo(task.file)
  const formData = new FormData()
  formData.append('createdAt', formatDate(shotTime))
  const baseName = task.file.name.replace(/\.[^.]+$/, '')
  if (payload) {
    formData.append('file', payload.main.blob, `${baseName}.jpg`)
    formData.append('thumb', payload.thumb.blob, `${baseName}.thumb.jpg`)
    formData.append('width', payload.main.width)
    formData.append('height', payload.main.height)
  } else {
    // 压缩失败兜底：原图未超限则直接上传（无缩略图，前端回退原图渲染）
    if (task.file.size > RAW_FALLBACK_BYTES) {
      task.status = 'failed'
      task.error = '压缩失败，且原图超过 4MB，请换一张'
      return
    }
    formData.append('file', task.file, task.file.name)
  }

  task.status = 'uploading'
  try {
    const data = unwrap(
      await activityApi.uploadActivityPhoto(props.activityId, formData, {
        onUploadProgress: (e) => {
          if (e.total) task.progress = Math.min(99, Math.round((e.loaded / e.total) * 100))
        },
      }),
    )
    const photo = data?.photo || {}
    photos.value = [{ ...photo, photoId: photo.photoId || photo.id }, ...photos.value]
    setTotal(data?.photoCount ?? photos.value.length)
    task.status = 'done'
    task.progress = 100
    emit('changed', { photo, photoCount: total.value })
  } catch (err) {
    task.status = 'failed'
    task.error = err?.message || '上传失败'
  }
}

const retryTask = (task) => {
  task.status = 'queued'
  task.error = ''
  pump()
}

const removeTask = (task) => {
  tasks.value = tasks.value.filter((t) => t.id !== task.id)
}

const openPreview = (photo) => {
  previewPath.value = photo.path
  showPreview.value = true
}

const closePreview = () => {
  showPreview.value = false
}

const handleDelete = async (photo) => {
  try {
    await ElMessageBox.confirm('删除后不可恢复，确定删除这张照片吗？', '删除照片', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    const data = unwrap(await activityApi.deleteActivityPhoto(photo.photoId || photo.id))
    const key = photo.photoId || photo.id
    photos.value = photos.value.filter((p) => (p.photoId || p.id) !== key)
    setTotal(data?.photoCount ?? Math.max(total.value - 1, 0))
    emit('changed', { photoCount: total.value })
    ElMessage.success('已删除')
  } catch (err) {
    ElMessage.error(err?.message || '删除失败')
  }
}

defineExpose({ openPicker })
</script>

<template>
  <div class="activityAlbum">
    <div v-if="canUpload" class="album-hint">
      照片会同时进入时间回忆，并在活动结束后归入对应日期
    </div>

    <input
      ref="fileInput"
      class="hiddenInput"
      type="file"
      accept=".jpg,.jpeg,.png"
      multiple
      @change="onPick"
    />

    <div v-if="tasks.length" class="taskList">
      <div class="taskSummary">
        <template v-if="pendingCount">正在上传 {{ pendingCount }} 张</template>
        <template v-else>有 {{ tasks.length }} 张未上传成功</template>
      </div>
      <div v-for="task in tasks" :key="task.id" class="taskItem" :class="task.status">
        <span class="taskName">{{ task.name }}</span>
        <span v-if="task.status === 'queued'" class="taskState">等待中</span>
        <span v-else-if="task.status === 'compressing'" class="taskState">压缩中</span>
        <span v-else-if="task.status === 'uploading'" class="taskState">
          上传中 {{ task.progress }}%
        </span>
        <span v-else class="taskState error" :title="task.error">{{ task.error || '上传失败' }}</span>
        <el-button
          v-if="task.status === 'failed'"
          type="primary"
          link
          size="small"
          @click="retryTask(task)"
        >
          <el-icon><RefreshRight /></el-icon>重试
        </el-button>
        <el-button
          v-if="task.status === 'failed'"
          type="info"
          link
          size="small"
          @click="removeTask(task)"
        >
          移除
        </el-button>
      </div>
    </div>

    <div class="albumBody" v-loading="loading">
      <div v-if="photos.length" class="photoGrid">
        <div v-for="photo in photos" :key="photo.photoId || photo.id" class="photoItem">
          <ThumbImage
            :thumb="photo.thumbPath"
            :path="photo.path"
            :alt="altOf(photo)"
            @click="openPreview(photo)"
          />
          <button
            v-if="photo.canDelete === 1"
            class="delBtn"
            title="删除照片"
            @click.stop="handleDelete(photo)"
          >
            <el-icon><Delete /></el-icon>
          </button>
        </div>
      </div>
      <div v-else-if="!loading" class="albumEmpty">还没有活动照片，把今天的留一张下来</div>
    </div>

    <div class="albumFooter">
      <el-button v-if="hasMore" type="primary" link :loading="loadingMore" @click="fetchPhotos(false)">
        加载更多
      </el-button>
      <el-button v-if="canUpload" type="primary" link @click="openPicker">
        <el-icon><Plus /></el-icon>上传照片
      </el-button>
      <span class="albumTotal" v-if="total">共 {{ total }} 张</span>
    </div>

    <ImgPreview v-if="showPreview" :imgPath="previewPath" @close="closePreview" />
  </div>
</template>

<style scoped lang="scss">
.activityAlbum {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.album-hint {
  font-size: 12px;
  color: var(--ink-3);
}

.hiddenInput {
  display: none;
}

.taskList {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  background-color: var(--paper);
  border: 1px dashed var(--line);
  border-radius: 10px;
}

.taskSummary {
  font-size: 12px;
  color: var(--ink-3);
}

.taskItem {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--ink-2);

  .taskName {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .taskState {
    color: var(--accent);
  }

  .taskState.error {
    color: #c45656;
  }
}

.albumBody {
  min-height: 80px;
}

.photoGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 10px;
}

.photoItem {
  position: relative;
  cursor: pointer;

  :deep(.thumb-box) {
    transition: 0.2s ease-in-out;
  }

  &:hover :deep(.thumb-box) {
    box-shadow: var(--shadow);
    transform: translateY(-2px);
  }

  &:hover .delBtn {
    opacity: 1;
  }
}

.delBtn {
  position: absolute;
  top: 6px;
  right: 6px;
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.18s;

  &:hover {
    background: var(--accent);
  }
}

.albumEmpty {
  padding: 22px 0;
  text-align: center;
  font-size: 13px;
  color: var(--ink-3);
  background-color: var(--paper);
  border-radius: 10px;
}

.albumFooter {
  display: flex;
  align-items: center;
  gap: 12px;

  .albumTotal {
    margin-left: auto;
    font-size: 12px;
    color: var(--ink-3);
  }
}
</style>
