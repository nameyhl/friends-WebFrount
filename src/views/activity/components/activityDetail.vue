<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import dayjs from 'dayjs'
import { Clock, Location, User, Calendar, Document, Expand } from '@element-plus/icons-vue'
import ActivityMap from './ActivityMap.vue'
import ImgPreview from '@/components/fsImg/imgPreview.vue'

const props = defineProps({
  activity: {
    type: Object,
    default: () => ({}),
  },
})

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
  if (isActivityEnded.value) return { text: '已结束', type: 'info' }
  if (isActivityStarted.value) return { text: '进行中', type: 'warning' }
  return { text: '未开始', type: 'success' }
})

const smallMapRef = ref(null)
const largeMapRef = ref(null)
const mapDialogVisible = ref(false)

const creatorName = computed(() => {
  return props.activity.creatorNickname || props.activity.creatorUsername || '-'
})

const creatorAvatar = computed(() => {
  const invitees = props.activity.invitees || []
  const creator = invitees.find(
    (i) => i.userId === props.activity.creator || i.id === props.activity.creator,
  )
  return creator?.avatar || ''
})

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
    const displayName = item.nickname || item.username
    let statusText = ''
    let statusType = ''
    if (isActivityStarted.value) {
      // 活动已开始：看 isCome
      statusText = item.isCome === 1 ? '已到达' : '未到达'
      statusType = item.isCome === 1 ? 'success' : 'warning'
    } else {
      // 活动未开始：看 isReading
      statusText = item.isReading === 1 ? '已读' : '未读'
      statusType = item.isReading === 1 ? 'success' : 'info'
    }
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
        <el-button type="primary" link>
          <el-icon><Expand /></el-icon>
          点击放大
        </el-button>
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
          :key="item.id"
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
    <div v-if="showCoverPreview" class="cover-preview-overlay">
      <ImgPreview :imgPath="coverUrl" @close="closeCoverPreview" />
    </div>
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
  height: 300px;
  border-radius: 10px;
  overflow: hidden;
  background: #f5f5f5;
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
  background: #f5f7fa;
  border-radius: 8px;
  .creator-name {
    font-weight: 600;
    color: #303133;
    font-size: 14px;
  }
  .creator-time {
    display: flex;
    align-items: center;
    gap: 4px;
    color: #909399;
    font-size: 13px;
    margin-left: auto;
  }
}

/* 信息卡片 */
.detail-info-card {
  background: #f5f7fa;
  padding: 16px 20px;
  border-radius: 8px;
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
    color: #409eff;
    font-size: 16px;
  }
  .info-label {
    color: #909399;
    min-width: 70px;
  }
  .info-value {
    color: #303133;
    flex: 1;
  }
}

/* 地图区域 */
.detail-map-section {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  overflow: hidden;
}
.map-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  background: #f5f7fa;
  cursor: pointer;
  .map-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    .el-icon {
      color: #409eff;
    }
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
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  padding-bottom: 8px;
  border-bottom: 1px solid #ebeef5;
  .el-icon {
    color: #409eff;
  }
}
.section-content {
  color: #606266;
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
  background: #f5f7fa;
  border-radius: 20px;
  border: 1px solid transparent;
  transition: border-color 0.2s;
  .invitee-name {
    font-size: 13px;
    color: #606266;
  }
  .invitee-status {
    margin-left: 4px;
  }
}
/* 已读/已到达：绿色边框 */
.invitee-success {
  border-color: #67c23a;
  background: #f0f9eb;
}
/* 未读：灰色边框 */
.invitee-info {
  border-color: #d3d4d6;
  background: #f4f4f5;
}
/* 未到达：橙色边框 */
.invitee-warning {
  border-color: #e6a23c;
  background: #fdf6ec;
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

/* 封面预览遮罩 */
.cover-preview-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}
</style>
