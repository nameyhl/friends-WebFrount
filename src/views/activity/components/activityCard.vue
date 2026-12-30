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
const statusTone = computed(() => {
  if (props.activity.status === 'cancelled') return 'cancelled'
  if (isEnded.value) return 'ended'
  if (isStarted.value) return 'active'
  return 'pending'
})
const statusText = computed(() => {
  if (props.activity.status === 'cancelled') return '已取消'
  if (isEnded.value) return '已结束'
  if (isStarted.value) return '进行中'
  return '未开始'
})

// 是否已读
const isReading = computed(() => {
  // 找到对应得用户
  const invitee = (props.activity.invitees || []).find((i) => i.userId === userStore.user.id)
  return invitee?.isReading === 1
})

const handleMarkRead = () => {
  emit('markRead', props.activity.id)
}

const handleArrive = () => {
  emit('arrive', props.activity.id)
}

const dateDay = computed(() =>
  props.activity.startTime ? dayjs(props.activity.startTime).format('DD') : '--',
)
const dateMonth = computed(() =>
  props.activity.startTime ? dayjs(props.activity.startTime).format('M月') : '',
)
const inviteeList = computed(() => props.activity.invitees || [])
const inviteeName = (item) => item.nickname || item.username || '友'
</script>
<template>
  <div class="activityCard">
    <div class="cardBody">
      <div class="actHead">
        <div class="actDate" :class="statusTone">
          <b>{{ dateDay }}</b>
          <span>{{ dateMonth }}</span>
        </div>
        <div class="actInfo">
          <div class="actName">{{ activity.name }}</div>
          <div class="actLoc">{{ activity.location || '地点待定' }}</div>
          <span class="statusChip" :class="statusTone">{{ statusText }}</span>
        </div>
      </div>
      <p class="actDetail">{{ activity.detail || '暂无活动详情' }}</p>
    </div>

    <div class="actFoot">
      <div class="avatars">
        <span
          v-for="item in inviteeList.slice(0, 3)"
          :key="item.id || item.userId"
          class="miniAvatar"
          :style="{ background: item.avatar ? `url(${item.avatar}) center/cover` : '' }"
        >
          <template v-if="!item.avatar">{{ inviteeName(item).slice(0, 1) }}</template>
        </span>
      </div>
      <span class="count">已报名 {{ inviteeList.length }} 人</span>
      <div class="spacer"></div>
      <el-button v-if="!isReading && !isStarted" type="primary" link @click="handleMarkRead">
        已读
      </el-button>
      <el-button v-if="isStarted && !isEnded" type="warning" link @click="handleArrive">
        到达
      </el-button>
      <el-button size="small" @click="toDetail(activity)">更多信息</el-button>
    </div>
  </div>
</template>
<style scoped>
.activityCard {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  transition: 0.2s;
}

.activityCard:hover {
  transform: translateY(-3px);
}

.cardBody {
  flex: 1;
  padding: 20px 20px 16px;
}

.actHead {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.actDate {
  width: 54px;
  flex-shrink: 0;
  padding: 8px 0;
  text-align: center;
  border-radius: 12px;
  background-color: var(--accent-soft);
  color: var(--accent-deep);
}

.actDate.pending {
  background-color: var(--sage-soft);
  color: #4e6b52;
}

.actDate.active {
  background-color: #fbf1dc;
  color: #9a6e17;
}

.actDate.ended {
  background-color: #f1ece4;
  color: var(--ink-3);
}

.actDate b {
  display: block;
  font-family: var(--display);
  font-size: 22px;
  font-weight: 900;
  line-height: 1.1;
}

.actDate span {
  font-size: 10px;
}

.actInfo {
  min-width: 0;
}

.actName {
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.actLoc {
  margin-top: 3px;
  font-size: 12px;
  color: var(--ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.statusChip {
  display: inline-block;
  margin-top: 8px;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  background-color: var(--sage-soft);
  color: #4e6b52;
}

.statusChip.active {
  background-color: #fbf1dc;
  color: #9a6e17;
}

.statusChip.ended {
  background-color: #f1ece4;
  color: var(--ink-3);
}

.statusChip.cancelled {
  background-color: #fbe9e6;
  color: #c2533f;
}

.actDetail {
  margin-top: 14px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
  min-height: 44px;
}

.actFoot {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 20px;
  border-top: 1px dashed var(--line);
  font-size: 12px;
  color: var(--ink-3);
}

.avatars {
  display: flex;
}

.miniAvatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, var(--sage), var(--gold));
  border: 2px solid #fff;
  margin-left: -6px;
}

.miniAvatar:first-child {
  margin-left: 0;
}

.count {
  margin-left: 2px;
}

.spacer {
  flex: 1;
}
</style>
