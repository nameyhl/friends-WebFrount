<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import {
  Clock,
  Location,
  User,
  Calendar,
  Document,
  Expand,
  Picture,
} from '@element-plus/icons-vue'
import stores from '@/stores/index.js'
import ActivityMap from './ActivityMap.vue'
import ActivityAlbum from './ActivityAlbum.vue'
import ImgPreview from '@/components/fsImg/imgPreview.vue'

const props = defineProps({
  activity: {
    type: Object,
    default: () => ({}),
  },
})

const router = useRouter()
const userStore = stores.useUserStore()

const albumRef = ref(null)
const photoCount = ref(Number(props.activity.photoCount) || 0)

watch(
  () => props.activity.photoCount,
  (value) => {
    photoCount.value = Number(value) || 0
  },
)

const now = ref(new Date())

const isActivityStarted = computed(() => {
  if (!props.activity.startTime) return false
  return now.value >= new Date(props.activity.startTime)
})

const isActivityEnded = computed(() => {
  if (!props.activity.endTime) return false
  return now.value >= new Date(props.activity.endTime)
})

const activityStatus = computed(() => {
  // 取消优先于时间状态：已取消的活动不再显示进行中/已结束
  if (props.activity.status === 'cancelled') return { text: '已取消', type: 'danger' }
  if (isActivityEnded.value) return { text: '已结束', type: 'info' }
  if (isActivityStarted.value) return { text: '进行中', type: 'warning' }
  return { text: '未开始', type: 'success' }
})

const smallMapRef = ref(null)
const largeMapRef = ref(null)
const mapDialogVisible = ref(false)

const creatorName = computed(() => {
  return (
    props.activity.creatorName || props.activity.creatorNickname || props.activity.creatorUsername || '-'
  )
})

const creatorAvatar = computed(() => {
  if (props.activity.creatorAvatar) return props.activity.creatorAvatar
  const invitees = props.activity.invitees || []
  const creator = invitees.find(
    (i) => i.userId === props.activity.creator || i.id === props.activity.creator,
  )
  return creator?.avatar || ''
})

// 当前用户是否活动成员（创建者或被邀请人），决定能否上传照片
const canUpload = computed(() => {
  const uid = userStore.user?.id
  if (!uid) return false
  if (props.activity.creator === uid) return true
  return (props.activity.invitees || []).some((item) => (item.userId || item.id) === uid)
})

const toMapPoint = () => {
  if (!props.activity.mapPointId) return
  router.push({ path: '/friendsMap', query: { pointId: props.activity.mapPointId } })
}

const startTimeStr = computed(() =>
  props.activity.startTime ? dayjs(props.activity.startTime).format('YYYY-MM-DD HH:mm') : '-',
)
const endTimeStr = computed(() =>
  props.activity.endTime ? dayjs(props.activity.endTime).format('YYYY-MM-DD HH:mm') : '-',
)
const createdAtStr = computed(() =>
  props.activity.createdAt ? dayjs(props.activity.createdAt).format('YYYY-MM-DD HH:mm') : '-',
)

const inviteeList = computed(() => {
  const list = props.activity.invitees || []
  return list.map((item) => {
    const displayName = item.userName || item.nickname || item.username || ''
    const started = isActivityStarted.value
    // 活动已开始看 isCome，未开始看 isReading
    const statusText = started
      ? item.isCome === 1
        ? '已到达'
        : '未到达'
      : item.isReading === 1
        ? '已读'
        : '未读'
    const statusType = started
      ? item.isCome === 1
        ? 'success'
        : 'warning'
      : item.isReading === 1
        ? 'success'
        : 'info'
    return {
      ...item,
      displayName,
      statusText,
      statusType,
    }
  })
})

// 统计
const statusStats = computed(() => {
  const total = inviteeList.value.length
  if (isActivityStarted.value) {
    const arrived = inviteeList.value.filter((i) => i.isCome === 1).length
    return { label: '已到达', count: arrived, total }
  } else {
    const read = inviteeList.value.filter((i) => i.isReading === 1).length
    return { label: '已读', count: read, total }
  }
})

const coverUrl = computed(() => props.activity.cover || '')

const showCoverPreview = ref(false)
const openCoverPreview = () => {
  if (coverUrl.value) showCoverPreview.value = true
}
const closeCoverPreview = () => {
  showCoverPreview.value = false
}

const openMapDialog = () => {
  mapDialogVisible.value = true
  nextTick(() => {
    setTimeout(() => {
      largeMapRef.value?.ensureMapReady?.()
    }, 100)
  })
}

onMounted(() => {
  nextTick(() => {
    smallMapRef.value?.ensureMapReady?.()
  })
})
</script>
<template>
  <div class="activityDetail">
    <!-- 封面 -->
    <div class="detail-cover" v-if="coverUrl" @click="openCoverPreview">
      <img :src="coverUrl" :alt="activity.name" />
    </div>

    <!-- 标题 -->
    <div class="detail-header">
      <el-tag :type="activityStatus.type" effect="dark" size="large">
        {{ activityStatus.text }}
      </el-tag>
    </div>

    <!-- 发布人信息 -->
    <div class="detail-creator">
      <el-avatar :size="36" :src="creatorAvatar" v-if="creatorAvatar"> </el-avatar>
      <el-avatar :size="36" v-else>
        {{ creatorName.charAt(0) }}
      </el-avatar>
      <span class="creator-name">{{ creatorName }}</span>
      <span class="creator-time">
        <el-icon><Calendar /></el-icon>
        发布于 {{ createdAtStr }}
      </span>
    </div>

    <!-- 基本信息卡片 -->
    <div class="detail-info-card">
      <div class="info-row">
        <el-icon><Clock /></el-icon>
        <span class="info-label">活动时间</span>
        <span class="info-value">{{ startTimeStr }} 至 {{ endTimeStr }}</span>
      </div>
      <div class="info-row">
        <el-icon><Location /></el-icon>
        <span class="info-label">活动地点</span>
        <span class="info-value">{{ activity.location || '-' }}</span>
      </div>
    </div>

    <!-- 地图 -->
    <div class="detail-map-section" v-if="activity.locationLngLat">
      <div class="map-header" @click="openMapDialog">
        <span class="map-title">
          <el-icon><Location /></el-icon>
          活动位置
        </span>
        <div class="map-actions">
          <el-button v-if="activity.mapPointId" type="primary" link @click.stop="toMapPoint">
            在地图中查看
          </el-button>
          <el-button type="primary" link>
            <el-icon><Expand /></el-icon>
            点击放大
          </el-button>
        </div>
      </div>
      <div class="detail-map-small">
        <ActivityMap
          ref="smallMapRef"
          :lng-lat="activity.locationLngLat"
          :location-name="activity.location"
          readonly
        />
      </div>
    </div>

    <!-- 活动详情 -->
    <div class="detail-section" v-if="activity.detail">
      <div class="section-title">
        <el-icon><Document /></el-icon>
        <span>活动详情</span>
      </div>
      <div class="section-content detail-text">
        {{ activity.detail }}
      </div>
    </div>

    <!-- 活动相册（仅活动成员可见，与 A20 权限一致） -->
    <div class="detail-section" v-if="canUpload">
      <div class="section-title">
        <el-icon><Picture /></el-icon>
        <span>活动相册{{ photoCount ? ` (${photoCount})` : '' }}</span>
        <el-button
          v-if="canUpload"
          type="primary"
          link
          class="title-action"
          @click="albumRef?.openPicker()"
        >
          上传照片
        </el-button>
      </div>
      <ActivityAlbum
        ref="albumRef"
        :activity-id="String(activity.id || '')"
        :can-upload="canUpload"
        @update:total="photoCount = $event"
      />
    </div>

    <!-- 邀请人员 -->
    <div class="detail-section" v-if="inviteeList.length">
      <div class="section-title">
        <el-icon><User /></el-icon>
        <span
          >邀请人员 ({{ statusStats.count }}/{{ statusStats.total }}{{ statusStats.label }})</span
        >
      </div>
      <div class="invitee-list">
        <div
          v-for="item in inviteeList"
          :key="item.userId || item.id"
          class="invitee-item"
          :class="'invitee-' + item.statusType"
        >
          <el-avatar :size="32" :src="item.avatar" v-if="item.avatar" />
          <el-avatar :size="32" v-else>
            {{ item.displayName.charAt(0) }}
          </el-avatar>
          <span class="invitee-name">{{ item.displayName }}</span>
          <el-tag :type="item.statusType" size="small" effect="plain" class="invitee-status">
            {{ item.statusText }}
          </el-tag>
        </div>
      </div>
    </div>

    <!-- 地图放大弹窗 -->
    <el-dialog v-model="mapDialogVisible" title="活动位置" width="80%" top="5vh" destroy-on-close>
      <div class="detail-map-large">
        <ActivityMap
          ref="largeMapRef"
          :lng-lat="activity.locationLngLat"
          :location-name="activity.location"
          readonly
        />
      </div>
    </el-dialog>

    <!-- 封面预览 -->
    <ImgPreview v-if="showCoverPreview" :imgPath="coverUrl" @close="closeCoverPreview" />
  </div>
</template>
<style scoped lang="scss">
.activityDetail {
  max-width: 800px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 封面 */
.detail-cover {
  position: relative;
  width: 100%;
  height: 280px;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid var(--line);
  background: var(--paper);
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  img {
    height: 100%;
    width: auto;
    max-width: 100%;
    object-fit: contain;
    display: block;
  }
  .type-badge {
    position: absolute;
    top: 14px;
    left: 14px;
    padding: 4px 14px;
    border-radius: 16px;
    background: rgba(0, 0, 0, 0.5);
    color: #fff;
    font-size: 13px;
    backdrop-filter: blur(4px);
  }
}

/* 标题 */
.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  .detail-title {
    margin: 0;
    font-size: 24px;
    font-weight: 700;
    color: #303133;
  }
}

/* 发布人 */
.detail-creator {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: var(--paper);
  border: 1px dashed var(--line);
  border-radius: 12px;
  .creator-name {
    font-weight: 600;
    color: var(--ink);
    font-size: 14px;
  }
  .creator-time {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--ink-3);
    font-size: 13px;
    margin-left: auto;
  }
}

/* 信息卡片 */
.detail-info-card {
  background: var(--paper);
  border: 1px solid var(--line);
  padding: 16px 20px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.info-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  .el-icon {
    color: var(--accent);
    font-size: 16px;
  }
  .info-label {
    color: var(--ink-3);
    min-width: 70px;
  }
  .info-value {
    color: var(--ink);
    flex: 1;
  }
}

/* 地图区域 */
.detail-map-section {
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
}
.map-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  background: var(--paper);
  cursor: pointer;
  .map-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
    .el-icon {
      color: var(--accent);
    }
  }
  .map-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}
.detail-map-small {
  height: 300px;
  cursor: pointer;
  :deep(.activity-map-wrapper) {
    min-height: unset;
    height: 300px;
    border: none;
    border-radius: 0;
  }
  :deep(.activity-map) {
    min-height: unset;
    height: 300px;
  }
}

/* 通用 section */
.detail-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--display);
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
  padding-bottom: 8px;
  border-bottom: 1px dashed var(--line);
  .el-icon {
    color: var(--accent);
  }
  .title-action {
    margin-left: auto;
  }
}
.section-content {
  color: var(--ink-2);
  font-size: 14px;
  line-height: 1.8;
}
.detail-text {
  white-space: pre-wrap;
  word-break: break-word;
}

/* 邀请人员 */
.invitee-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.invitee-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px 6px 6px;
  background: var(--paper);
  border-radius: 20px;
  border: 1px solid transparent;
  transition: border-color 0.2s;
  .invitee-name {
    font-size: 13px;
    color: var(--ink-2);
  }
  .invitee-status {
    margin-left: 4px;
  }
}
/* 已读/已到达：绿色边框 */
.invitee-success {
  border-color: #bcd4be;
  background: var(--sage-soft);
}
/* 未读：灰色边框 */
.invitee-info {
  border-color: var(--line);
  background: #f4efe7;
}
/* 未到达：橙色边框 */
.invitee-warning {
  border-color: #efd9a8;
  background: #fbf1dc;
}

/* 放大地图弹窗 */
.detail-map-large {
  height: 70vh;
  :deep(.activity-map-wrapper) {
    min-height: unset;
    height: 70vh;
    border: none;
  }
  :deep(.activity-map) {
    min-height: unset;
    height: 70vh;
  }
}
</style>
