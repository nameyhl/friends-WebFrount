<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import stores from '@/stores/index.js'
import { fromNow } from '@/utils/dayjs.js'

const router = useRouter()
const notificationStore = stores.useNotificationStore()
const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()

const TYPE_META = {
  comment: { label: '评论', color: '#c96f3b' },
  want: { label: '想去', color: '#b8860b' },
  activity_invite: { label: '活动邀请', color: '#4a7c59' },
  activity_status: { label: '活动状态', color: '#4a7c59' },
  circle_join: { label: '入圈通知', color: '#5b6f8c' },
  system: { label: '系统', color: '#8a8377' },
}

const filters = [
  { value: '', label: '全部' },
  { value: 'comment', label: '评论' },
  { value: 'want', label: '想去' },
  { value: 'activity_invite', label: '活动邀请' },
  { value: 'activity_status', label: '活动状态' },
  { value: 'circle_join', label: '入圈通知' },
  { value: 'system', label: '系统' },
]

const markingAll = ref(false)

const list = computed(() => notificationStore.list)
const loading = computed(() => notificationStore.loading)

const filterCount = (value) => {
  if (!value) return notificationStore.unreadCount
  return notificationStore.byType[value] || 0
}

const handleTypeChange = (value) => {
  if (notificationStore.activeType === value) return
  notificationStore.activeType = value
  notificationStore.fetchList({ reset: true })
}

const handleScroll = (event) => {
  const el = event.target
  if (el.scrollHeight - el.scrollTop - el.clientHeight > 80) return
  if (!notificationStore.hasMore || notificationStore.loading) return
  notificationStore.fetchList()
}

const handleAllRead = () => {
  if (markingAll.value || notificationStore.unreadCount === 0) return
  markingAll.value = true
  notificationStore
    .markAllRead()
    .then(() => {
      ElMessage.success('已全部标记为已读')
    })
    .catch(() => {
      ElMessage.error('标记失败，请稍后重试')
    })
    .finally(() => {
      markingAll.value = false
    })
}

const openMessage = async (item) => {
  notificationStore.markRead(item.id)
  if (item.targetType === 'circleMap' && item.targetId) {
    router.push({ path: '/friendsMap', query: { pointId: item.targetId } })
    return
  }
  if (item.targetType === 'activity' && item.targetId) {
    router.push({ path: '/activity', query: { activityId: item.targetId } })
    return
  }
  if (item.targetType === 'circle' && item.targetId) {
    if (userStore.user?.isSuperAdmin) {
      router.push({ path: '/circle', query: { circleId: item.targetId } })
      return
    }
    const target = circleStore.circleList.find(
      (circle) => String(circle.circleId) === String(item.targetId),
    )
    if (target) {
      circleStore.setCheckedCircle(target)
      router.push('/friendsMap')
      return
    }
    ElMessage.info('你已加入新圈子，可在右上角切换')
  }
}

onMounted(() => {
  notificationStore.fetchUnread()
  notificationStore.fetchList({ reset: true })
})
</script>

<template>
  <div class="messageView flex-column">
    <div class="headRow">
      <div>
        <div class="pageTitle">消息中心</div>
        <div class="pageSub">
          <template v-if="notificationStore.unreadCount > 0">
            当前圈子有 {{ notificationStore.unreadCount }} 条未读消息
          </template>
          <template v-else>还没有未读消息，安静地很</template>
        </div>
      </div>
      <div class="spacer"></div>
      <el-button
        plain
        :loading="markingAll"
        :disabled="notificationStore.unreadCount === 0"
        @click="handleAllRead"
      >
        全部已读
      </el-button>
    </div>

    <div class="pillRow">
      <button
        v-for="item in filters"
        :key="item.value"
        class="pill"
        :class="{ on: notificationStore.activeType === item.value }"
        @click="handleTypeChange(item.value)"
      >
        {{ item.label }}
        <span v-if="filterCount(item.value) > 0" class="pillCount">
          {{ filterCount(item.value) }}
        </span>
      </button>
    </div>

    <div class="messageList" @scroll="handleScroll">
      <div v-if="!loading && list.length === 0" class="emptyState">
        暂无消息
      </div>
      <div
        v-for="item in list"
        :key="item.id"
        class="messageItem"
        :class="{ unread: !item.isRead }"
        @click="openMessage(item)"
      >
        <div class="msgAvatar" :style="{ backgroundColor: TYPE_META[item.type]?.color || '#8a8377' }">
          {{ (TYPE_META[item.type]?.label || '消息').slice(0, 1) }}
        </div>
        <div class="msgBody">
          <div class="msgTop">
            <span class="msgTitle">{{ item.title }}</span>
            <span class="msgType">{{ TYPE_META[item.type]?.label || item.type }}</span>
          </div>
          <div v-if="item.content" class="msgContent">{{ item.content }}</div>
          <div class="msgMeta">
            <span v-if="item.actorName">{{ item.actorName }}</span>
            <span>{{ fromNow(item.createdAt) }}</span>
          </div>
        </div>
        <span v-if="!item.isRead" class="unreadDot"></span>
      </div>
      <div v-if="loading" class="listTip">加载中...</div>
      <div v-else-if="list.length > 0 && !notificationStore.hasMore" class="listTip">
        没有更多了
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.messageView {
  height: 100%;
  overflow: hidden;
}

.headRow {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 18px;
  flex-shrink: 0;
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

.pillRow {
  display: flex;
  gap: 8px;
  margin-bottom: 18px;
  overflow-x: auto;
  padding-bottom: 4px;
  flex-shrink: 0;
}

.pill {
  flex-shrink: 0;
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

.pillCount {
  margin-left: 4px;
  font-size: 11px;
  opacity: 0.75;
}

.messageList {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

.messageItem {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 18px;
  margin-bottom: 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background-color: #fff;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    transform: translateY(-1px);
  }

  &.unread {
    background-color: var(--accent-soft);
    border-color: rgba(201, 111, 59, 0.28);
  }
}

.msgAvatar {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 12px;
  color: #fff6ec;
  font-size: 14px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.msgBody {
  flex: 1;
  min-width: 0;
}

.msgTop {
  display: flex;
  align-items: center;
  gap: 8px;
}

.msgTitle {
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.msgType {
  flex-shrink: 0;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  background-color: #f4efe6;
  color: var(--ink-3);
}

.msgContent {
  margin-top: 4px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ink-2);
  word-break: break-word;
}

.msgMeta {
  margin-top: 6px;
  display: flex;
  gap: 10px;
  font-size: 12px;
  color: var(--ink-3);
}

.unreadDot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--accent);
  margin-top: 8px;
  flex-shrink: 0;
}

.listTip {
  padding: 14px 0 24px;
  text-align: center;
  font-size: 12px;
  color: var(--ink-3);
}

.emptyState {
  padding: 80px 0;
  text-align: center;
  font-size: 13px;
  color: var(--ink-3);
}

@include mobile {
  .headRow {
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }

  .pageTitle {
    font-size: 20px;
  }

  .pageSub {
    font-size: 12px;
    width: 100%;
  }

  .pillRow {
    margin-bottom: 12px;
  }

  .pill {
    padding: 7px 14px;
  }

  .messageItem {
    gap: 10px;
    padding: 12px 12px;
    margin-bottom: 8px;

    &:hover {
      transform: none;
    }
  }

  .msgAvatar {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    font-size: 13px;
  }

  .msgTitle {
    font-size: 13px;
  }

  .emptyState {
    padding: 48px 0;
  }
}
</style>
