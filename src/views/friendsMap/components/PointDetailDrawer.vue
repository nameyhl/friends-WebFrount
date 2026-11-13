<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Close } from '@element-plus/icons-vue'
import { circleMapApi } from '@/api/index.js'
import stores from '@/stores/index.js'
import { formatDate, fromNow } from '@/utils/dayjs.js'
import { useBreakpoint } from '@/composables/useBreakpoint'

const { isMobile } = useBreakpoint()

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  point: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['update:modelValue'])

const interactionStore = stores.usePointInteractionStore()

const comments = ref([])
const cursor = ref('')
const hasMore = ref(true)
const loading = ref(false)
const submitting = ref(false)
const wantLoading = ref(false)
const content = ref('')
const anonymous = ref(false)
const anonymousName = ref('')

const counts = computed(() => {
  if (!props.point?.id) return { photoCount: 0, commentCount: 0, wantCount: 0, reacted: 0 }
  return interactionStore.get(props.point.id)
})

const contentLength = computed(() => [...content.value].length)
const canSubmit = computed(
  () => contentLength.value > 0 && contentLength.value <= 200 && !submitting.value,
)

const closeDrawer = () => {
  emit('update:modelValue', false)
}

const fetchComments = ({ reset = false } = {}) => {
  if (!props.point?.id || loading.value) return
  if (!reset && !hasMore.value) return
  if (reset) {
    comments.value = []
    cursor.value = ''
    hasMore.value = true
  }
  loading.value = true
  circleMapApi
    .getComments(props.point.id, {
      cursor: cursor.value || undefined,
      size: 20,
    })
    .then((res) => {
      const data = res.data || {}
      comments.value = reset ? data.list || [] : comments.value.concat(data.list || [])
      cursor.value = data.nextCursor || ''
      hasMore.value = !!data.hasMore
    })
    .catch((error) => {
      ElMessage.error(error.message || '评论加载失败')
    })
    .finally(() => {
      loading.value = false
    })
}

const handleScroll = (event) => {
  const el = event.target
  if (el.scrollHeight - el.scrollTop - el.clientHeight > 60) return
  fetchComments()
}

const handleWant = () => {
  if (!props.point?.id || wantLoading.value) return
  wantLoading.value = true
  interactionStore
    .toggleWant(props.point.id)
    .then(() => {
      ElMessage.success(counts.value.reacted ? '已标记想去' : '已取消想去')
    })
    .catch((error) => {
      ElMessage.error(error.message || '操作失败')
    })
    .finally(() => {
      wantLoading.value = false
    })
}

const submitComment = () => {
  if (!props.point?.id || submitting.value) return
  if (contentLength.value === 0) {
    ElMessage.warning('先写点什么吧')
    return
  }
  if (contentLength.value > 200) {
    ElMessage.warning('评论最多 200 字')
    return
  }
  if (anonymous.value && !anonymousName.value.trim()) {
    ElMessage.warning('请填写匿名名称')
    return
  }
  submitting.value = true
  circleMapApi
    .addComment(props.point.id, {
      content: content.value,
      isAnonymous: anonymous.value ? 1 : 0,
      anonymousName: anonymous.value ? anonymousName.value.trim() : '',
    })
    .then((res) => {
      const data = res.data || {}
      if (data.comment) {
        comments.value.unshift(data.comment)
      }
      if (typeof data.commentCount === 'number') {
        interactionStore.setCommentCount(props.point.id, data.commentCount)
      }
      content.value = ''
      ElMessage.success('评论成功')
    })
    .catch((error) => {
      ElMessage.error(error.message || '评论失败')
    })
    .finally(() => {
      submitting.value = false
    })
}

const removeComment = (item) => {
  ElMessageBox.confirm('确认删除这条评论？', '提示', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      return circleMapApi.deleteComment(item.id)
    })
    .then((res) => {
      comments.value = comments.value.filter((row) => row.id !== item.id)
      if (typeof res.data?.commentCount === 'number') {
        interactionStore.setCommentCount(props.point.id, res.data.commentCount)
      }
      ElMessage.success('已删除')
    })
    .catch(() => {})
}

watch(
  () => [props.modelValue, props.point?.id],
  ([visible, id], old) => {
    if (!visible || !id) return
    if (!old || old[0] !== true || old[1] !== id) {
      content.value = ''
      fetchComments({ reset: true })
    }
  },
  { immediate: true },
)
</script>

<template>
  <el-drawer
    :model-value="modelValue"
    :direction="isMobile ? 'btt' : 'rtl'"
    :size="isMobile ? '82%' : '420px'"
    :with-header="false"
    class="pointDrawer"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-if="point" class="pdWrap">
      <div class="pdHead">
        <div class="pdHeadText">
          <div class="pdTitle">{{ point.formatted_address || point.address || '地点详情' }}</div>
          <div class="pdTime">{{ formatDate(point.createdAt, 'YYYY-MM-DD HH:mm') }}</div>
        </div>
        <button class="pdClose" type="button" @click="closeDrawer">
          <el-icon><Close /></el-icon>
        </button>
      </div>

      <div class="pdStats">
        <span class="pdStat">照片 {{ counts.photoCount }}</span>
        <button
          class="wantBtn"
          :class="{ on: counts.reacted }"
          type="button"
          :disabled="wantLoading"
          @click="handleWant"
        >
          {{ counts.reacted ? '已想去' : '想去' }} · {{ counts.wantCount }}
        </button>
      </div>

      <p v-if="point.description" class="pdDesc">{{ point.description }}</p>

      <div class="pdDivider"></div>
      <div class="commentHead">
        <span class="commentTitle">评论 {{ counts.commentCount }}</span>
      </div>

      <div class="commentList" @scroll="handleScroll">
        <div v-if="!loading && comments.length === 0" class="commentEmpty">
          还没有评论，来说两句吧
        </div>
        <div v-for="item in comments" :key="item.id" class="commentItem">
          <div class="commentAvatar">
            <img v-if="item.userAvatar" :src="item.userAvatar" alt="" />
            <span v-else>{{ (item.userName || '友').slice(0, 1) }}</span>
          </div>
          <div class="commentBody">
            <div class="commentTop">
              <span class="commentName">{{ item.userName || '老友' }}</span>
              <span class="commentTime">{{ fromNow(item.createdAt) }}</span>
              <button
                v-if="item.canDelete"
                class="commentDelete"
                type="button"
                @click="removeComment(item)"
              >
                删除
              </button>
            </div>
            <div class="commentText">{{ item.content }}</div>
          </div>
        </div>
        <div v-if="loading" class="commentTip">加载中...</div>
        <div v-else-if="comments.length > 0 && !hasMore" class="commentTip">没有更多了</div>
      </div>

      <div class="commentEditor">
        <el-input
          v-model="content"
          type="textarea"
          :rows="2"
          resize="none"
          placeholder="写下你的评论..."
        />
        <div class="editorRow">
          <span class="editorCount" :class="{ over: contentLength > 200 }">
            {{ contentLength }}/200
          </span>
          <el-button type="primary" size="small" :disabled="!canSubmit" @click="submitComment">
            发布
          </el-button>
        </div>
        <div class="anonRow">
          <span class="anonLabel">匿名评价</span>
          <el-switch v-model="anonymous" size="small" />
        </div>
        <el-input
          v-if="anonymous"
          v-model="anonymousName"
          class="anonInput"
          maxlength="20"
          show-word-limit
          placeholder="填写匿名名称"
        />
      </div>
    </div>
  </el-drawer>
</template>

<style scoped lang="scss">
.pdWrap {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 4px 2px;
}

.pdHead {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.pdHeadText {
  flex: 1;
  min-width: 0;
}

.pdTitle {
  font-family: var(--display);
  font-size: 18px;
  font-weight: 800;
  line-height: 1.4;
  color: var(--ink);
}

.pdTime {
  margin-top: 4px;
  font-size: 12px;
  color: var(--ink-3);
}

.pdClose {
  width: 28px;
  height: 28px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background-color: #fff;
  color: var(--ink-3);
  cursor: pointer;
  display: grid;
  place-items: center;

  &:hover {
    color: var(--accent);
    border-color: var(--accent);
  }
}

.pdStats {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
}

.pdStat {
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--ink-2);
  background-color: #f4efe6;
}

.wantBtn {
  padding: 5px 14px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background-color: #fff;
  font-size: 12px;
  color: var(--ink-2);
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  &.on {
    border-color: var(--accent);
    background-color: var(--accent);
    color: #fff6ec;
  }
}

.pdDesc {
  margin-top: 12px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
  word-break: break-word;
}

.pdDivider {
  height: 1px;
  margin: 16px 0;
  background-color: var(--line);
}

.commentHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.commentTitle {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.commentList {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
}

.commentItem {
  display: flex;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px dashed var(--line);
}

.commentAvatar {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 50%;
  overflow: hidden;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  color: #fff8f0;
  background: linear-gradient(135deg, var(--accent), var(--gold));

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.commentBody {
  flex: 1;
  min-width: 0;
}

.commentTop {
  display: flex;
  align-items: center;
  gap: 8px;
}

.commentName {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
}

.commentTime {
  font-size: 11px;
  color: var(--ink-3);
}

.commentDelete {
  margin-left: auto;
  border: none;
  background: none;
  font-size: 11px;
  color: var(--ink-3);
  cursor: pointer;

  &:hover {
    color: var(--accent);
  }
}

.commentText {
  margin-top: 3px;
  font-size: 13px;
  line-height: 1.65;
  color: var(--ink-2);
  word-break: break-word;
  white-space: pre-wrap;
}

.commentTip,
.commentEmpty {
  padding: 18px 0;
  text-align: center;
  font-size: 12px;
  color: var(--ink-3);
}

.commentEditor {
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

.editorRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
}

.editorCount {
  font-size: 11px;
  color: var(--ink-3);

  &.over {
    color: #c0392b;
  }
}

.anonRow {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.anonLabel {
  font-size: 12px;
  color: var(--ink-2);
}

.anonInput {
  margin-top: 8px;
}
</style>
