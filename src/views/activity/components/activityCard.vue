<script setup>
import { computed } from 'vue'
import stores from '@/stores'

const userStore = stores.useUserStore()
import dayjs from 'dayjs'
const props = defineProps({
  activity: {
    type: Object,
    default: () => {},
  },
})

const emit = defineEmits(['toDetail', 'markRead', 'arrive'])
const toDetail = (activity) => {
  emit('toDetail', activity)
}

const now = new Date()
const isStarted = computed(() => {
  if (!props.activity.startTime) return false
  return now >= new Date(props.activity.startTime)
})
const isEnded = computed(() => {
  if (!props.activity.endTime) return false
  return now >= new Date(props.activity.endTime)
})
const statusClass = computed(() => {
  if (isEnded.value) return 'status-ended'
  if (isStarted.value) return 'status-active'
  return 'status-pending'
})
const statusText = computed(() => {
  if (isEnded.value) return '已结束'
  if (isStarted.value) return '进行中'
  return '未开始'
})

// 是否已读
const isReading = computed(() => {
  // 找到对应得用户
  const invitee = props.activity.invitees.find((i) => i.userId === userStore.user.id)
  return invitee?.isReading === 1
})

const handleMarkRead = () => {
  emit('markRead', props.activity.id)
}

const handleArrive = () => {
  emit('arrive', props.activity.id)
}
</script>
<template>
  <div class="activityCard" :class="statusClass">
    <div class="activityCardHeader">
      <div class="activityCardHeaderTitle">
        活动名字:
        {{ props.activity.name }}
      </div>
      <div class="activityCardHeaderTime">
        活动时间:
        {{ dayjs(props.activity.startTime).format('YYYY-MM-DD HH:mm') }} -
        {{ dayjs(props.activity.endTime).format('YYYY-MM-DD HH:mm') }}
        <span class="status-badge" :class="statusClass">{{ statusText }}</span>
      </div>
    </div>
    <div class="activityCardImg">
      <img :src="props.activity.cover" alt="" />
    </div>
    <div class="activityCardDetail">
      活动详情:
      {{ props.activity.detail }}
    </div>
    <div class="activityCardLocation">
      活动地点:
      {{ props.activity.location }}
    </div>
    <div class="activityCardFooter">
      <el-button v-if="!isReading && !isStarted" type="primary" @click="handleMarkRead"
        >已读</el-button
      >
      <el-button v-if="isStarted && !isEnded" type="info" @click="handleArrive">到达</el-button>
      <el-button type="info" @click="toDetail(props.activity)">更多信息</el-button>
    </div>
  </div>
</template>
<style scoped>
.activityCard {
  box-sizing: border-box;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 8px;
  transition: transform 0.25s ease;
}

/* 未开始：绿色 */
.status-pending {
  border-color: #67c23a;
  background: #f0f9eb;
}

/* 进行中：橙色 */
.status-active {
  border-color: #e6a23c;
  background: #fdf6ec;
}

/* 已结束：灰色 */
.status-ended {
  border-color: #909399;
  background: #f4f4f5;
}

/* 状态标签 */
.status-badge {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 8px;
  border-radius: 10px;
  font-size: 12px;
  color: #fff;
}
.status-badge.status-pending {
  background: #67c23a;
}
.status-badge.status-active {
  background: #e6a23c;
}
.status-badge.status-ended {
  background: #909399;
}

.activityCardImg {
  height: 100px;
  display: flex;
  justify-content: center;
  align-items: center;
}
img {
  height: 100%;
  width: auto;
  max-width: 100%;
  object-fit: contain;
}
/* 活动详情 */
.activityCardDetail {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 20px;
  height: 60px;
}
.activityCardLocation {
  margin-top: 10px;
  line-height: 20px;
  height: 20px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
  overflow: hidden;
  text-overflow: ellipsis;
}
.activityCardFooter {
  text-align: right;
  margin-top: 10px;
}
</style>
