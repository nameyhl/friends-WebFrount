<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Plus } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import storeApi from '@/api/store.js'
import circleApi from '@/api/circle.js'
import activityApi from '@/api/activity.js'
import stores from '@/stores'
import DesktopOnlyTip from '@/components/DesktopOnlyTip.vue'
import { useDesktopOnly } from '@/composables/useDesktopOnly'

const router = useRouter()
const storeStore = stores.useStoreStore()
const userStore = stores.useUserStore()

const {
  open: l3Open,
  feature: l3Feature,
  guard: guardL3,
  proceed: l3Proceed,
} = useDesktopOnly()

const errorText = (error, fallback) => error?.message || fallback

const formatDate = (value) => {
  if (!value) return ''
  return String(value).replace('T', ' ').slice(0, 16)
}

/* ==================== 投票列表 ==================== */
const viewType = ref('list')
const statusFilter = ref('open')
const voteList = ref([])
const listLoading = ref(false)

const loadVotes = async () => {
  listLoading.value = true
  try {
    const res = await storeApi.getVoteList({
      status: statusFilter.value || undefined,
      page: 1,
      size: 50,
    })
    voteList.value = res.data?.list || []
  } catch (error) {
    ElMessage.error(errorText(error, '获取投票列表失败'))
    voteList.value = []
  } finally {
    listLoading.value = false
  }
}
loadVotes()

const changeStatus = (status) => {
  statusFilter.value = status
  loadVotes()
}

/* ==================== 投票详情 ==================== */
const currentVote = ref(null)
const detailLoading = ref(false)

const openDetail = async (vote) => {
  viewType.value = 'detail'
  detailLoading.value = true
  currentVote.value = { id: vote.id, title: vote.title, options: [] }
  try {
    const res = await storeApi.getVoteDetail(vote.id)
    currentVote.value = res.data
  } catch (error) {
    ElMessage.error(errorText(error, '获取投票详情失败'))
    viewType.value = 'list'
  } finally {
    detailLoading.value = false
  }
}

const backToList = () => {
  viewType.value = 'list'
  currentVote.value = null
  loadVotes()
}

const backToStore = () => {
  storeStore.setStoreType('storeList')
}

const isOpen = computed(() => currentVote.value?.status === 'open')

const canVote = computed(() => {
  if (!currentVote.value) return false
  if (currentVote.value.canVote !== undefined) return !!currentVote.value.canVote
  return isOpen.value
})

const percentOf = (option) => {
  const total = currentVote.value?.totalVotes || 0
  if (!total) return 0
  return Math.round(((option.voteCount || 0) / total) * 100)
}

const chooseOption = async (option) => {
  if (!isOpen.value || detailLoading.value) return
  if (!canVote.value) {
    ElMessage.warning('只有参与人和发起人可以投票')
    return
  }
  if (currentVote.value.myOptionId === option.id) return
  detailLoading.value = true
  const hadVoted = !!currentVote.value.myOptionId
  try {
    const res = await storeApi.chooseVote(currentVote.value.id, option.id)
    currentVote.value = res.data
    ElMessage.success(hadVoted ? '改票成功' : '投票成功')
  } catch (error) {
    ElMessage.error(errorText(error, '投票失败'))
    if (error?.code === 40901) {
      await refreshDetail()
    }
  } finally {
    detailLoading.value = false
  }
}

const refreshDetail = async () => {
  if (!currentVote.value?.id) return
  try {
    const res = await storeApi.getVoteDetail(currentVote.value.id)
    currentVote.value = res.data
  } catch (error) {
    console.error('刷新投票详情失败:', error)
  }
}

const closeVote = async () => {
  try {
    await storeApi.closeVote(currentVote.value.id)
    ElMessage.success('投票已结束')
    await refreshDetail()
  } catch (error) {
    ElMessage.error(errorText(error, '结束投票失败'))
  }
}

/* ==================== 发起投票 ==================== */
const goCreate = () => {
  guardL3('发起约饭投票', () => {
    storeStore.setStoreType('foodVoteCreate')
  })
}

/* ==================== 结果转活动（D4-2） ==================== */
const activityVisible = ref(false)
const activitySubmitting = ref(false)
const memberList = ref([])
const memberLoading = ref(false)

const getDefaultActivityTime = () => {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const y = tomorrow.getFullYear()
  const m = String(tomorrow.getMonth() + 1).padStart(2, '0')
  const d = String(tomorrow.getDate()).padStart(2, '0')
  return [`${y}-${m}-${d} 18:00:00`, `${y}-${m}-${d} 21:00:00`]
}

const activityForm = ref({
  optionId: '',
  name: '',
  activityTime: getDefaultActivityTime(),
  invitees: [],
  type: '其他',
})

const sortedOptions = computed(() =>
  [...(currentVote.value?.options || [])].sort((a, b) => b.voteCount - a.voteCount),
)

const selectedOption = computed(() =>
  (currentVote.value?.options || []).find((item) => item.id === activityForm.value.optionId),
)

const loadMembers = async () => {
  memberLoading.value = true
  try {
    const res = await circleApi.getCircleUserList()
    memberList.value = res.data || []
  } catch (error) {
    console.error('获取成员列表失败:', error)
    memberList.value = []
  } finally {
    memberLoading.value = false
  }
}

const openActivity = async () => {
  const winner = sortedOptions.value[0]
  if (!winner) {
    ElMessage.warning('暂无投票结果')
    return
  }
  activityForm.value = {
    optionId: winner.id,
    name: `一起去${winner.storeName}`,
    activityTime: getDefaultActivityTime(),
    invitees: userStore.user?.id ? [userStore.user.id] : [],
    type: '其他',
  }
  activityVisible.value = true
  if (memberList.value.length === 0) {
    loadMembers()
  }
}

const submitActivity = async () => {
  const form = activityForm.value
  const option = selectedOption.value
  if (!form.name.trim()) {
    ElMessage.warning('请输入活动名称')
    return
  }
  if (!form.activityTime || !form.activityTime[0]) {
    ElMessage.warning('请选择活动时间')
    return
  }
  if (!option) {
    ElMessage.warning('请选择活动店铺')
    return
  }
  if (!option.location) {
    ElMessage.error('该店铺缺少坐标，无法转入好友地图')
    return
  }

  const formData = new FormData()
  const invitees = Array.from(
    new Set([...(form.invitees || []), userStore.user?.id].filter(Boolean)),
  )
  formData.append('name', form.name.trim())
  formData.append('startTime', form.activityTime[0])
  formData.append('endTime', form.activityTime[1])
  formData.append('invitees', invitees.join(','))
  formData.append('location', option.storeAddress || option.storeName || '')
  formData.append('locationLngLat', option.location)
  formData.append('type', form.type)
  formData.append('detail', `由约饭投票「${currentVote.value?.title || '约饭投票'}」发起，结果：${option.storeName}`)

  activitySubmitting.value = true
  try {
    await activityApi.createActivity(formData)
    ElMessage.success('活动发布成功，已加入好友地图')
    activityVisible.value = false
    router.push('/activity')
  } catch (error) {
    ElMessage.error(errorText(error, '活动发布失败'))
  } finally {
    activitySubmitting.value = false
  }
}
</script>

<template>
  <div class="foodVote flex-column">
    <!-- 列表 -->
    <template v-if="viewType === 'list'">
      <div class="headRow">
        <button class="backBtn" @click="backToStore">
          <el-icon><ArrowLeft /></el-icon>返回店铺
        </button>
        <div>
          <div class="pageTitle">约饭投票</div>
          <div class="pageSub">选城市挑店，叫上参与人一起定</div>
        </div>
        <div class="spacer"></div>
        <el-radio-group v-model="statusFilter" size="small" @change="changeStatus">
          <el-radio-button value="open">进行中</el-radio-button>
          <el-radio-button value="closed">已结束</el-radio-button>
          <el-radio-button value="">全部</el-radio-button>
        </el-radio-group>
        <el-button type="primary" :icon="Plus" @click="goCreate">发起投票</el-button>
      </div>

      <div class="listScroll flex-1" v-loading="listLoading">
        <div class="voteGrid">
          <div v-for="item in voteList" :key="item.id" class="voteCard" @click="openDetail(item)">
            <div class="voteTop">
              <b class="voteTitle">{{ item.title }}</b>
              <span class="statusTag" :class="{ on: item.status === 'open' }">
                {{ item.status === 'open' ? '进行中' : '已结束' }}
              </span>
            </div>
            <div class="voteMeta">
              <span>截止 {{ formatDate(item.deadline) }}</span>
              <span>{{ item.totalVotes }} 票</span>
            </div>
            <div class="voteFoot">
              <span v-if="item.isVoted" class="votedMark">已投票</span>
              <span v-else-if="item.isParticipant" class="inviteMark">邀你投票</span>
              <span v-else class="unvotedMark">还没投票</span>
              <span class="detailLink">查看详情 →</span>
            </div>
          </div>
          <el-empty v-if="!listLoading && voteList.length === 0" class="emptyBlock" description="暂无投票，发起一个吧" />
        </div>
      </div>
    </template>

    <!-- 详情 -->
    <template v-else>
      <div class="headRow">
        <button class="backBtn" @click="backToList">
          <el-icon><ArrowLeft /></el-icon>返回列表
        </button>
        <div>
          <div class="pageTitle">{{ currentVote?.title }}</div>
          <div class="pageSub">
            {{ isOpen ? `截止 ${formatDate(currentVote?.deadline)}` : '投票已结束' }} ·
            共 {{ currentVote?.totalVotes || 0 }} 票 ·
            {{ currentVote?.participants?.length || 0 }} 位参与人
          </div>
        </div>
        <div class="spacer"></div>
        <el-button v-if="isOpen" @click="closeVote">结束投票</el-button>
        <el-button v-if="!isOpen" type="primary" @click="openActivity">用结果发起活动</el-button>
      </div>

      <div class="listScroll flex-1" v-loading="detailLoading">
        <div v-if="isOpen && !canVote" class="voteTip">
          本次投票仅限参与人和发起人投票，你可以查看实时结果
        </div>
        <div v-if="(currentVote?.participants || []).length" class="participantBox">
          <span class="participantLabel">参与人</span>
          <span
            v-for="member in currentVote.participants"
            :key="member.userId"
            class="participantChip"
          >
            {{ member.nickname || member.username || '成员' }}
          </span>
        </div>
        <div class="optionList">
          <div
            v-for="option in currentVote?.options || []"
            :key="option.id"
            class="optionRow"
            :class="{ mine: currentVote?.myOptionId === option.id, clickable: isOpen && canVote }"
            @click="chooseOption(option)"
          >
            <div class="optionHead">
              <div class="optionName">
                <span class="optionIndex">{{ option.sortNo + 1 }}</span>
                <b>{{ option.storeName }}</b>
              </div>
              <div class="optionRight">
                <span class="count">{{ option.voteCount }} 票</span>
                <span class="percent">{{ percentOf(option) }}%</span>
              </div>
            </div>
            <div class="bar">
              <div class="barInner" :style="{ width: percentOf(option) + '%' }"></div>
            </div>
            <div class="optionMeta">
              <span>{{ option.storeAddress || '暂无地址' }}</span>
              <span v-if="currentVote?.myOptionId === option.id" class="mineMark">我的选择</span>
            </div>
          </div>
          <el-empty v-if="!detailLoading && (currentVote?.options || []).length === 0" description="暂无选项" />
        </div>

        <div v-if="!isOpen" class="resultBox">
          <div class="resultTitle">最终结果</div>
          <div class="resultStore">{{ sortedOptions[0]?.storeName || '暂无结果' }}</div>
          <div class="resultSub">共 {{ currentVote?.totalVotes || 0 }} 票，可一键转为活动</div>
          <el-button type="primary" @click="openActivity">用结果发起活动</el-button>
        </div>
      </div>
    </template>

    <!-- 结果转活动 -->
    <el-dialog v-model="activityVisible" title="用投票结果发起活动" width="560px">
      <el-form label-width="88px" v-loading="memberLoading">
        <el-form-item label="活动店铺">
          <el-select v-model="activityForm.optionId" style="width: 100%">
            <el-option
              v-for="item in sortedOptions"
              :key="item.id"
              :label="`${item.storeName}（${item.voteCount} 票）`"
              :value="item.id"
            />
          </el-select>
          <div class="formTip">
            {{ selectedOption?.storeAddress || '暂无地址' }}
          </div>
        </el-form-item>
        <el-form-item label="活动名称">
          <el-input v-model="activityForm.name" maxlength="50" placeholder="请输入活动名称" />
        </el-form-item>
        <el-form-item label="活动时间">
          <el-date-picker
            v-model="activityForm.activityTime"
            type="datetimerange"
            value-format="YYYY-MM-DD HH:mm:ss"
            placeholder="请选择活动时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="邀请人员">
          <el-select
            v-model="activityForm.invitees"
            multiple
            filterable
            clearable
            placeholder="请选择邀请人员"
            style="width: 100%"
          >
            <el-option
              v-for="member in memberList"
              :key="member.userId"
              :label="member.nickname || member.username"
              :value="member.userId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="活动类型">
          <el-select v-model="activityForm.type" style="width: 100%">
            <el-option label="运动" value="运动" />
            <el-option label="游戏" value="游戏" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="activityVisible = false">取消</el-button>
        <el-button type="primary" :loading="activitySubmitting" @click="submitActivity">发布活动</el-button>
      </template>
    </el-dialog>

    <DesktopOnlyTip v-model="l3Open" :feature="l3Feature" @continue="l3Proceed" />
  </div>
</template>

<style scoped lang="scss">
.foodVote {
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

.backBtn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background-color: #fff;
  color: var(--ink-2);
  font-family: var(--body);
  font-size: 13px;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
}

.listScroll {
  overflow-y: auto;
  padding-right: 4px;
}

.voteGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
  align-content: start;
}

.voteCard {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  cursor: pointer;
  transition: 0.2s;

  &:hover {
    transform: translateY(-3px);
    border-color: var(--accent);
  }
}

.voteTop {
  display: flex;
  align-items: center;
  gap: 10px;
}

.voteTitle {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 16px;
  color: var(--ink);
}

.statusTag {
  flex-shrink: 0;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  background-color: #f1f1f1;
  color: var(--ink-3);

  &.on {
    background-color: var(--accent-soft);
    color: var(--accent-deep);
  }
}

.voteMeta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--ink-3);
}

.voteFoot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
  font-size: 12px;
}

.votedMark {
  color: var(--accent-deep);
  font-weight: 600;
}

.unvotedMark {
  color: var(--ink-3);
}

.inviteMark {
  padding: 2px 10px;
  border-radius: 999px;
  background-color: var(--accent-soft);
  color: var(--accent-deep);
  font-weight: 600;
}

.voteTip {
  margin-bottom: 12px;
  padding: 10px 14px;
  border: 1px dashed var(--accent);
  border-radius: 10px;
  background-color: var(--accent-soft);
  font-size: 12px;
  color: var(--accent-deep);
}

.participantBox {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.participantLabel {
  font-size: 12px;
  color: var(--ink-3);
}

.participantChip {
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background-color: #fff;
  font-size: 12px;
  color: var(--ink-2);
}

.detailLink {
  color: var(--ink-3);
}

.emptyBlock {
  grid-column: 1 / -1;
}

.optionList {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.optionRow {
  padding: 16px 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background-color: var(--card);
  transition: 0.18s;

  &.clickable {
    cursor: pointer;

    &:hover {
      border-color: var(--accent);
    }
  }

  &.mine {
    border-color: var(--accent);
    background-color: var(--accent-soft);
  }
}

.optionHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.optionName {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  b {
    font-size: 15px;
    color: var(--ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.optionIndex {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: var(--ink);
  color: #fff6ec;
  font-size: 12px;
}

.optionRight {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.count {
  font-size: 13px;
  color: var(--ink-2);
}

.percent {
  font-family: var(--display);
  font-size: 16px;
  font-weight: 900;
  color: var(--accent-deep);
}

.bar {
  height: 8px;
  margin: 10px 0 8px;
  border-radius: 999px;
  background-color: #f1ede7;
  overflow: hidden;
}

.barInner {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #f2c879, #e89a5b);
  transition: width 0.3s;
}

.optionMeta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  color: var(--ink-3);
}

.mineMark {
  flex-shrink: 0;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  background-color: var(--accent);
  color: #fff;
}

.resultBox {
  margin-top: 20px;
  padding: 22px;
  border: 1px dashed var(--accent);
  border-radius: var(--radius);
  background-color: var(--accent-soft);
  text-align: center;
}

.resultTitle {
  font-size: 12px;
  color: var(--ink-3);
  letter-spacing: 2px;
}

.resultStore {
  margin: 8px 0 4px;
  font-family: var(--display);
  font-size: 26px;
  font-weight: 900;
  color: var(--ink);
}

.resultSub {
  margin-bottom: 14px;
  font-size: 12px;
  color: var(--ink-3);
}

.formTip {
  margin-top: 4px;
  font-size: 12px;
  color: var(--ink-3);
}
</style>
