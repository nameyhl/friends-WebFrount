import { ref } from 'vue'
import { defineStore } from 'pinia'
import notificationApi from '@/api/notification.js'

// 与后端 notification.type 一致
export const NOTIFICATION_TYPES = [
  'comment',
  'want',
  'activity_invite',
  'activity_status',
  'circle_join',
  'system',
]

const emptyByType = () => {
  const result = {}
  NOTIFICATION_TYPES.forEach((type) => {
    result[type] = 0
  })
  return result
}

const useNotificationStore = defineStore('notification', () => {
  const unreadCount = ref(0)
  const byType = ref(emptyByType())
  const summary = ref([])
  const list = ref([])
  const cursor = ref('')
  const hasMore = ref(true)
  const loading = ref(false)
  const activeType = ref('')

  // 切圈/登出时清空，避免上一个圈子的数据串到新圈子
  const reset = () => {
    unreadCount.value = 0
    byType.value = emptyByType()
    summary.value = []
    list.value = []
    cursor.value = ''
    hasMore.value = true
    loading.value = false
    activeType.value = ''
  }

  const fetchUnread = () => {
    return notificationApi
      .getUnreadCount()
      .then((res) => {
        unreadCount.value = Number(res.data?.count || 0)
        byType.value = { ...emptyByType(), ...(res.data?.byType || {}) }
      })
      .catch(() => {})
  }

  const fetchSummary = () => {
    return notificationApi
      .getUnreadSummary()
      .then((res) => {
        summary.value = Array.isArray(res.data) ? res.data : []
      })
      .catch(() => {})
  }

  const fetchList = ({ reset: isReset = false } = {}) => {
    if (loading.value) return Promise.resolve()
    if (!isReset && !hasMore.value) return Promise.resolve()
    if (isReset) {
      cursor.value = ''
      hasMore.value = true
    }
    loading.value = true
    return notificationApi
      .getList({
        type: activeType.value || undefined,
        cursor: cursor.value || undefined,
        size: 20,
      })
      .then((res) => {
        const data = res.data || {}
        const items = data.list || []
        list.value = isReset ? items : list.value.concat(items)
        cursor.value = data.nextCursor || ''
        hasMore.value = !!data.hasMore
      })
      .finally(() => {
        loading.value = false
      })
  }

  // 单条已读：先本地更新，失败再回滚
  const markRead = (id) => {
    const item = list.value.find((msg) => msg.id === id)
    if (!item || item.isRead) return Promise.resolve()
    item.isRead = 1
    unreadCount.value = Math.max(0, unreadCount.value - 1)
    if (byType.value[item.type] > 0) {
      byType.value[item.type] -= 1
    }
    return notificationApi
      .read(id)
      .then((res) => {
        if (typeof res.data?.count === 'number') {
          unreadCount.value = res.data.count
        }
      })
      .catch(() => {
        item.isRead = 0
        unreadCount.value += 1
        byType.value[item.type] += 1
      })
  }

  // 全部已读（当前类型）
  const markAllRead = () => {
    const type = activeType.value
    const unreadItems = list.value.filter(
      (msg) => !msg.isRead && (!type || msg.type === type),
    )
    if (!unreadItems.length && unreadCount.value === 0) return Promise.resolve()
    const snapshot = list.value.map((msg) => ({ id: msg.id, isRead: msg.isRead }))
    const snapshotCount = unreadCount.value
    const snapshotByType = { ...byType.value }
    list.value.forEach((msg) => {
      if (!type || msg.type === type) msg.isRead = 1
    })
    if (type) {
      unreadCount.value = Math.max(0, unreadCount.value - byType.value[type])
      byType.value[type] = 0
    } else {
      unreadCount.value = 0
      byType.value = emptyByType()
    }
    return notificationApi.readAll(type || undefined).catch((error) => {
      list.value.forEach((msg) => {
        const old = snapshot.find((row) => row.id === msg.id)
        if (old) msg.isRead = old.isRead
      })
      unreadCount.value = snapshotCount
      byType.value = snapshotByType
      throw error
    })
  }

  return {
    unreadCount,
    byType,
    summary,
    list,
    cursor,
    hasMore,
    loading,
    activeType,
    reset,
    fetchUnread,
    fetchSummary,
    fetchList,
    markRead,
    markAllRead,
  }
})

export default useNotificationStore
