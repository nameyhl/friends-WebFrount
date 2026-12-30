<script setup>
import { computed, onMounted, ref } from 'vue'
import circleMapApi from '@/api/circleMap'
import storeApi from '@/api/store'
import activityApi from '@/api/activity'
import AiApi from '@/api/aiApi'
import bindApi from '@/api/bindApi'
import stores from '@/stores/index.js'

const props = defineProps({
  action: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['resolved'])

const userStore = stores.useUserStore()

const ACTION_META = {
  create_map_point: { icon: '📍', label: '新建地点' },
  save_store: { icon: '🏪', label: '点亮店铺' },
  create_activity: { icon: '🎉', label: '发起活动' },
  create_food_vote: { icon: '🍜', label: '发起投票' },
}

const meta = computed(
  () => ACTION_META[props.action.actionType] || { icon: '✨', label: '待确认操作' },
)
const payload = computed(() => props.action.payload || {})
const status = ref(props.action.status || 'pending')
const loading = ref(false)
const errorText = ref('')

// ===== 活动邀请人（可选，圈内成员多选，默认带上发起人自己） =====
const memberOptions = ref([])
const membersLoading = ref(false)
const invitees = ref([])

const isActivityCard = computed(() => props.action.actionType === 'create_activity')

const loadMembers = async () => {
  if (!isActivityCard.value || membersLoading.value) return
  membersLoading.value = true
  try {
    const res = await bindApi.getCircleUserList()
    const list = res?.code === 200 ? res.data || [] : []
    memberOptions.value = list.map((item) => ({
      value: String(item.userId || item.id),
      label: item.nickname || item.username || item.userId,
    }))
  } catch (error) {
    console.warn('加载圈子成员失败，邀请人下拉不可用:', error?.message)
  } finally {
    membersLoading.value = false
  }
}

const initInvitees = () => {
  const selfId = userStore.user?.id ? String(userStore.user.id) : ''
  const fromPayload = (payload.value.inviteeIds || []).map(String)
  const merged = new Set(fromPayload)
  if (selfId) merged.add(selfId)
  invitees.value = Array.from(merged)
}

const inviteeNames = computed(() =>
  invitees.value
    .map((id) => memberOptions.value.find((item) => item.value === id)?.label || id)
    .join('、'),
)

onMounted(() => {
  if (!isActivityCard.value) return
  initInvitees()
  if (status.value === 'pending') loadMembers()
})

const statusText = computed(() => {
  if (status.value === 'confirmed') return '已创建'
  if (status.value === 'cancelled') return '已取消'
  if (status.value === 'expired') return '已过期'
  if (status.value === 'failed') return '操作失败'
  return '待确认 · 10 分钟内有效'
})

const detailRows = computed(() => {
  const p = payload.value
  switch (props.action.actionType) {
    case 'create_map_point':
      return [
        ['名称', p.name || '未命名地点'],
        ['地址', p.address],
        ['坐标', `${p.lng}, ${p.lat}`],
        ...(p.description ? [['备注', p.description]] : []),
      ]
    case 'save_store':
      return [
        ['店铺', p.name],
        ['地址', p.address],
        ...(p.tags ? [['标签', p.tags]] : []),
        ...(p.comment ? [['推荐语', p.comment]] : []),
      ]
    case 'create_activity':
      return [
        ['活动', p.name],
        ['时间', `${p.startTime} ~ ${p.endTime}`],
        ['地点', p.location],
        ['类型', p.type],
        // 待确认时邀请人用下拉编辑，确认后再显示为文字
        ...(status.value !== 'pending' && invitees.value.length
          ? [['邀请人', inviteeNames.value]]
          : []),
      ]
    case 'create_food_vote':
      return [
        ['标题', p.title],
        ['候选店铺', `${p.storeIds?.length || 0} 家`],
        ['截止时间', `${p.deadlineHours} 小时内`],
      ]
    default:
      return []
  }
})

const apiConfig = () => ({
  headers: { 'x-ai-action-id': props.action.actionId },
})

const handlers = {
  create_map_point: (p) =>
    circleMapApi.createCircleMap(
      {
        name: p.name,
        address: p.address,
        latitude: p.lat,
        longitude: p.lng,
        description: p.description,
      },
      apiConfig(),
    ),
  save_store: () => storeApi.addCollect({}, apiConfig()),
  // 活动：把用户在确认卡片上选的邀请人一起提交（不选则只有发起人自己）
  create_activity: (p, selected) =>
    activityApi.createActivity({ invitees: selected || [] }, apiConfig()),
  create_food_vote: () => storeApi.createVote({}, apiConfig()),
}

const resolve = (nextStatus) => {
  status.value = nextStatus
  emit('resolved', { actionId: props.action.actionId, status: nextStatus })
}

const confirm = async () => {
  if (loading.value || status.value !== 'pending') return
  const handler = handlers[props.action.actionType]
  if (!handler) {
    errorText.value = '暂不支持该操作'
    resolve('failed')
    return
  }
  loading.value = true
  errorText.value = ''
  try {
    await handler(payload.value, invitees.value)
    resolve('confirmed')
  } catch (error) {
    errorText.value = error?.message || '操作失败，请重试'
    if (error?.code === 404 || error?.message?.includes('过期')) {
      resolve('expired')
    }
  } finally {
    loading.value = false
  }
}

const cancel = async () => {
  if (loading.value || status.value !== 'pending') return
  loading.value = true
  errorText.value = ''
  try {
    await AiApi.cancelAction(props.action.actionId)
    resolve('cancelled')
  } catch (error) {
    errorText.value = error?.message || '取消失败，请重试'
    if (error?.message?.includes('过期')) resolve('expired')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="actionCard" :class="status">
    <div class="actionHead">
      <span class="actionIcon">{{ meta.icon }}</span>
      <span class="actionLabel">{{ meta.label }}</span>
      <span class="actionStatus">{{ statusText }}</span>
    </div>
    <div class="actionBody">
      <div v-for="[label, value] in detailRows" :key="label" class="actionRow">
        <span class="rowLabel">{{ label }}</span>
        <span class="rowValue">{{ value || '—' }}</span>
      </div>

      <!-- 邀请人：可选，圈内成员多选；默认已包含发起人自己 -->
      <div v-if="status === 'pending' && isActivityCard" class="actionRow">
        <span class="rowLabel">邀请人</span>
        <el-select
          v-model="invitees"
          class="inviteeSelect"
          multiple
          collapse-tags
          collapse-tags-tooltip
          filterable
          clearable
          :loading="membersLoading"
          placeholder="可不选，默认只有你自己"
        >
          <el-option
            v-for="member in memberOptions"
            :key="member.value"
            :label="member.label"
            :value="member.value"
          />
        </el-select>
      </div>
    </div>
    <div v-if="errorText" class="actionError">{{ errorText }}</div>
    <div v-if="status === 'pending'" class="actionFoot">
      <el-button size="small" :disabled="loading" @click="cancel">取消</el-button>
      <el-button size="small" type="primary" :loading="loading" @click="confirm">
        确认创建
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.actionCard {
  margin-top: 10px;
  max-width: 420px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: linear-gradient(180deg, #fffdf8, #fff);
  box-shadow: 0 4px 14px rgba(43, 38, 34, 0.06);
  overflow: hidden;
}

.actionHead {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px dashed var(--line);
  background-color: var(--paper);
}

.actionIcon {
  font-size: 16px;
}

.actionLabel {
  font-family: var(--display);
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.actionStatus {
  margin-left: auto;
  font-size: 11px;
  color: var(--gold);
}

.actionBody {
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.actionRow {
  display: flex;
  gap: 10px;
  font-size: 13px;
  line-height: 1.6;
}

.rowLabel {
  flex-shrink: 0;
  width: 58px;
  color: var(--ink-3);
}

.rowValue {
  flex: 1;
  min-width: 0;
  color: var(--ink);
  word-break: break-word;
}

.inviteeSelect {
  flex: 1;
  min-width: 0;
}

.actionError {
  padding: 0 14px 8px;
  font-size: 12px;
  color: #c2533f;
}

.actionFoot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--line);
}

.actionCard.confirmed .actionStatus {
  color: var(--sage);
}

.actionCard.cancelled,
.actionCard.expired,
.actionCard.failed {
  opacity: 0.72;
}

.actionCard.cancelled .actionStatus,
.actionCard.expired .actionStatus,
.actionCard.failed .actionStatus {
  color: var(--ink-3);
}
</style>
