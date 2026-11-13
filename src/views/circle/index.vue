<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { Search, Plus } from '@element-plus/icons-vue'
import { useRoute } from 'vue-router'
import addForm from './components/addForm.vue'
import circleApi from '@/api/circle.js'
import bindApi from '@/api/bindApi.js'
import stores from '@/stores'
import { formatDate } from '@/utils/dayjs.js'
import bindForm from './components/bindForm.vue'
import DesktopOnlyTip from '@/components/DesktopOnlyTip.vue'
import { useDesktopOnly } from '@/composables/useDesktopOnly'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()
const isSuperAdmin = userStore.isSuperAdmin
const highlightId = ref('')
const form = ref({
  name: '',
})

const addFormRef = ref(null)

const {
  open: l3Open,
  feature: l3Feature,
  guard: guardL3,
  proceed: l3Proceed,
} = useDesktopOnly()

const openAddCircle = () => {
  guardL3('创建圈子', () => addFormRef.value.openAddDialog())
}

const circleList = ref([])
const tableLoading = ref(false)
const page = ref(1)
const size = ref(20)
const total = ref(0)
// 获取所有圈子
const getAllCircle = (searchValue) => {
  tableLoading.value = true
  circleApi
    .getAllCircle({
      name: searchValue ?? form.value.name,
      page: page.value,
      size: size.value,
    })
    .then((res) => {
      circleList.value = res.data.circles
      total.value = res.data.total
      tableLoading.value = false
      applyCircleDeepLink()
    })
}

// 消息中心深链：高亮目标圈子
const applyCircleDeepLink = () => {
  const circleId = route.query.circleId
  if (!circleId) return
  highlightId.value = String(circleId)
  nextTick(() => {
    const el = document.querySelector(`[data-circle-id="${circleId}"]`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

const handleSearch = () => {
  page.value = 1
  getAllCircle(form.value.name)
}

// 圈子首字
const circleInitial = (item) => (item.name || '圈').slice(0, 1)

const deleteCircle = (id) => {
  circleApi.deleteCircle(id).then(() => {
    ElMessage.success('删除成功')
    getAllCircle()
  })
}

const sureDeleteCircle = (row) => {
  ElMessageBox.confirm(`确认删除圈子${row.name}？`, '警告', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => {
    deleteCircle(row.id)
  })
}
if (isSuperAdmin) {
  getAllCircle()
}

watch(
  () => route.query.circleId,
  (circleId) => {
    if (circleId) applyCircleDeepLink()
  },
)

const bindFormRef = ref(null)
// 打开加入用户弹窗
const openBindUserDialog = (row) => {
  guardL3('成员绑定', () => bindFormRef.value.openBindUserDialog(row))
}

const sizeChange = (val) => {
  size.value = val
  page.value = 1
  getAllCircle()
}

const pageChange = (val) => {
  page.value = val
  getAllCircle()
}

/* ==================== 圈内治理（D7-1 公告 / D7-2 角色） ==================== */
const governanceRef = ref(null)
const announcementList = ref([])
const myRole = ref('member')
const announcementLoading = ref(false)
const memberList = ref([])
const memberLoading = ref(false)
const highlightUserId = ref('')

const scrollToTargetMember = () => {
  if (!highlightUserId.value) return
  nextTick(() => {
    const el = governanceRef.value?.querySelector(
      `[data-member-id="${highlightUserId.value}"]`,
    )
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

const governanceCircle = computed(() => circleStore.checkedCircle || null)
const canManage = computed(() => myRole.value === 'owner' || myRole.value === 'admin')
const isOwner = computed(() => myRole.value === 'owner')

const roleText = (role) => {
  if (role === 'owner') return '圈主'
  if (role === 'admin') return '管理员'
  return '普通成员'
}

const loadAnnouncements = () => {
  if (!governanceCircle.value) return
  announcementLoading.value = true
  circleApi
    .getAnnouncementList()
    .then((res) => {
      announcementList.value = res.data?.list || []
      myRole.value = res.data?.myRole || 'member'
    })
    .catch((error) => {
      ElMessage.error(error?.message || '获取公告失败')
    })
    .finally(() => {
      announcementLoading.value = false
    })
}

const loadMembers = () => {
  if (!governanceCircle.value) return
  memberLoading.value = true
  bindApi
    .getCircleUserList()
    .then((res) => {
      memberList.value = res.data || []
      scrollToTargetMember()
    })
    .catch((error) => {
      console.error('获取圈子成员失败:', error)
    })
    .finally(() => {
      memberLoading.value = false
    })
}

const loadGovernance = () => {
  announcementList.value = []
  memberList.value = []
  myRole.value = 'member'
  loadAnnouncements()
  loadMembers()
}

// 深链：/circle?circleId=xx&userId=yy 定位到圈子的成员区块并高亮该成员
const applyGovernanceDeepLink = () => {
  highlightUserId.value = route.query.userId ? String(route.query.userId) : ''
  const circleId = route.query.circleId
  if (!circleId || !circleStore.circleList.length) return
  const target = circleStore.circleList.find(
    (item) =>
      String(item.id) === String(circleId) ||
      String(item.circleId) === String(circleId),
  )
  if (target && circleStore.checkedCircle?.id !== target.id) {
    circleStore.setCheckedCircle(target)
  }
  nextTick(() => {
    governanceRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
  scrollToTargetMember()
}

watch(
  () => route.query.userId,
  (userId) => {
    if (!userId) return
    highlightUserId.value = String(userId)
    scrollToTargetMember()
  },
)

watch(
  () => circleStore.checkedCircle?.id,
  () => {
    loadGovernance()
    applyGovernanceDeepLink()
  },
)

loadGovernance()
applyGovernanceDeepLink()

/* ==================== 发布公告 ==================== */
const announcementVisible = ref(false)
const announcementSubmitting = ref(false)
const announcementForm = ref({ content: '', pinned: false })

const openAnnouncement = () => {
  guardL3('发布公告', () => {
    announcementForm.value = { content: '', pinned: false }
    announcementVisible.value = true
  })
}

const submitAnnouncement = () => {
  const content = announcementForm.value.content.trim()
  if (!content) {
    ElMessage.warning('请输入公告内容')
    return
  }
  announcementSubmitting.value = true
  circleApi
    .createAnnouncement({
      content,
      pinned: announcementForm.value.pinned ? 1 : 0,
    })
    .then(() => {
      ElMessage.success('公告已发布')
      announcementVisible.value = false
      loadAnnouncements()
    })
    .catch((error) => {
      ElMessage.error(error?.message || '发布公告失败')
    })
    .finally(() => {
      announcementSubmitting.value = false
    })
}

const togglePin = (item) => {
  circleApi
    .pinAnnouncement(item.id, item.pinned ? 0 : 1)
    .then(() => {
      ElMessage.success(item.pinned ? '已取消置顶' : '已置顶')
      loadAnnouncements()
    })
    .catch((error) => {
      ElMessage.error(error?.message || '操作失败')
    })
}

const removeAnnouncement = (item) => {
  ElMessageBox.confirm('确认删除这条公告？', '提示', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => circleApi.deleteAnnouncement(item.id))
    .then(() => {
      ElMessage.success('公告已删除')
      loadAnnouncements()
    })
    .catch((error) => {
      if (error !== 'cancel') {
        ElMessage.error(error?.message || '删除公告失败')
      }
    })
}

/* ==================== 成员角色 ==================== */
const handleRoleChange = (member, role) => {
  bindApi
    .updateRole({
      circleId: governanceCircle.value?.circleId,
      userId: member.userId,
      role,
    })
    .then(() => {
      member.role = role
      ElMessage.success('角色已更新')
    })
    .catch((error) => {
      ElMessage.error(error?.message || '角色更新失败')
      loadMembers()
    })
}
</script>
<template>
  <div class="circleView">
    <div class="headRow">
      <div>
        <div class="pageTitle">老友圈</div>
        <div class="pageSub">每个圈子是一段独立的小世界，好友们在这里共享地图、相册与回忆</div>
      </div>
      <div class="spacer"></div>
      <template v-if="isSuperAdmin">
        <el-input
          v-model="form.name"
          class="searchInput"
          placeholder="输入名称查询"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" :icon="Plus" @click="openAddCircle">创建圈子</el-button>
      </template>
    </div>

    <!-- 圈内治理：公告 + 成员（D7-1 / D7-2） -->
    <div v-if="governanceCircle" ref="governanceRef" class="governance">
      <div class="govHead">
        <div>
          <div class="govTitle">
            圈内公告
            <span class="govCircle">{{ governanceCircle.circleName || '当前圈子' }}</span>
          </div>
          <div class="govSub">
            {{ canManage ? '你可以发布、置顶和删除公告（最多 3 条）' : '普通成员仅可查看公告' }}
          </div>
        </div>
        <div class="spacer"></div>
        <el-button v-if="canManage" type="primary" size="small" :icon="Plus" @click="openAnnouncement">
          发布公告
        </el-button>
      </div>

      <div v-loading="announcementLoading" class="announcementList">
        <div
          v-for="item in announcementList"
          :key="item.id"
          class="announcementItem"
          :class="{ pinned: item.pinned }"
        >
          <div class="annTop">
            <span v-if="item.pinned" class="pinTag">置顶</span>
            <span class="annMeta">
              {{ item.creatorName || '圈友' }} · {{ formatDate(item.createdAt, 'YYYY-MM-DD HH:mm') }}
            </span>
            <div class="spacer"></div>
            <template v-if="canManage">
              <el-button text size="small" @click="togglePin(item)">
                {{ item.pinned ? '取消置顶' : '置顶' }}
              </el-button>
              <el-button text size="small" class="dangerBtn" @click="removeAnnouncement(item)">
                删除
              </el-button>
            </template>
          </div>
          <div class="annContent">{{ item.content }}</div>
        </div>
        <el-empty
          v-if="!announcementLoading && announcementList.length === 0"
          description="暂无公告"
          :image-size="60"
        />
      </div>

      <div class="govHead memberHead">
        <div>
          <div class="govTitle">成员管理</div>
          <div class="govSub">
            {{
              isOwner
                ? '圈主可设置管理员；管理员可删除圈内他人的评论与活动'
                : '仅圈主可调整成员角色'
            }}
          </div>
        </div>
      </div>

      <div v-loading="memberLoading" class="memberList">
        <div
          v-for="member in memberList"
          :key="member.userId"
          class="memberItem"
          :class="{ 'is-target': highlightUserId === String(member.userId) }"
          :data-member-id="member.userId"
        >
          <div class="memberAvatar">{{ (member.nickname || member.username || '友').slice(0, 1) }}</div>
          <div class="memberInfo">
            <b>{{ member.nickname || member.username }}</b>
            <span>{{ member.username }}</span>
          </div>
          <span class="roleTag" :class="member.role">{{ roleText(member.role) }}</span>
          <el-select
            v-if="isOwner && member.role !== 'owner'"
            :model-value="member.role"
            size="small"
            class="roleSelect"
            @change="(val) => handleRoleChange(member, val)"
          >
            <el-option label="管理员" value="admin" />
            <el-option label="普通成员" value="member" />
          </el-select>
        </div>
        <el-empty
          v-if="!memberLoading && memberList.length === 0"
          description="暂无成员"
          :image-size="60"
        />
      </div>
    </div>

    <template v-if="isSuperAdmin">
      <div v-loading="tableLoading" class="circleGrid">
        <div
          v-for="item in circleList"
          :key="item.id"
          class="circleCard"
          :class="{ 'is-target': highlightId === String(item.id) }"
          :data-circle-id="item.id"
        >
          <div class="cardTop">
            <div class="circleAvatar">{{ circleInitial(item) }}</div>
            <div class="circleMeta">
              <b>{{ item.name }}</b>
              <span>创建于 {{ formatDate(item.createdAt, 'YYYY-MM-DD') }}</span>
            </div>
            <span class="tag">{{ item.userNumber || 0 }} 位成员</span>
          </div>
          <p class="circleDesc">{{ item.description || '这个圈子还没有描述' }}</p>
          <div class="circleFoot">
            <span class="creator">创建人 {{ item.nickname || '未知' }}</span>
          </div>
          <div class="circleActions">
            <el-button size="small" @click="openBindUserDialog(item)">加入用户</el-button>
            <el-button size="small" class="dangerBtn" text @click="sureDeleteCircle(item)">
              删除
            </el-button>
          </div>
        </div>

        <div class="newCircle" @click="openAddCircle">
          <div class="plus">+</div>
          <div class="newTitle">创建一个新圈子</div>
          <div class="newSub">和朋友们开启新的共同记忆</div>
        </div>
      </div>

      <div v-if="total > 0" class="pager">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next"
          :page-sizes="[10, 20, 30, 50]"
          :current-page="page"
          :page-size="size"
          :total="total"
          @size-change="sizeChange"
          @current-change="pageChange"
        />
      </div>
    </template>

    <addForm ref="addFormRef" :get-all-circle="getAllCircle"></addForm>
    <bindForm ref="bindFormRef" :get-all-circle="getAllCircle"></bindForm>

    <!-- 发布公告 -->
    <el-dialog v-model="announcementVisible" title="发布圈内公告" width="520px">
      <el-form label-width="72px">
        <el-form-item label="内容">
          <el-input
            v-model="announcementForm.content"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            placeholder="写点什么告诉圈里的朋友吧（最多 500 字）"
          />
        </el-form-item>
        <el-form-item label="置顶">
          <el-switch v-model="announcementForm.pinned" />
          <span class="formTip">每个圈子最多 1 条置顶公告</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="announcementVisible = false">取消</el-button>
        <el-button type="primary" :loading="announcementSubmitting" @click="submitAnnouncement">
          发布
        </el-button>
      </template>
    </el-dialog>

    <DesktopOnlyTip
      v-model="l3Open"
      :feature="l3Feature"
      @continue="l3Proceed"
    />
  </div>
</template>

<style scoped lang="scss">
.circleView {
  height: 100%;
  overflow-y: auto;
  padding-right: 4px;
}

.headRow {
  display: flex;
  align-items: flex-end;
  gap: 14px;
  margin-bottom: 22px;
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

.searchInput {
  width: 220px;
}

.circleGrid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
  min-height: 120px;
}

.circleCard {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 22px;
  overflow: hidden;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  transition: 0.2s;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 4px;
    background: linear-gradient(90deg, var(--accent), var(--gold));
  }

  &:hover {
    transform: translateY(-3px);
  }

  &.is-target {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px rgba(201, 111, 59, 0.25), var(--shadow);
  }
}

.cardTop {
  display: flex;
  align-items: center;
  gap: 10px;
}

.circleAvatar {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-family: var(--display);
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, var(--accent), var(--gold));
}

.circleMeta {
  min-width: 0;

  b {
    display: block;
    font-size: 15px;
    color: var(--ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    display: block;
    margin-top: 2px;
    font-size: 11px;
    color: var(--ink-3);
  }
}

.tag {
  margin-left: auto;
  flex-shrink: 0;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  background-color: var(--sage-soft);
  color: #4e6b52;
}

.circleDesc {
  min-height: 40px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ink-2);
  word-break: break-all;
}

.circleFoot {
  display: flex;
  align-items: center;
}

.creator {
  font-size: 12px;
  color: var(--ink-3);
}

.circleActions {
  display: flex;
  gap: 8px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
}

.dangerBtn {
  margin-left: auto;
  color: #c2543f;

  &:hover {
    color: #a8452f;
    background-color: #f9ece7;
  }
}

.newCircle {
  min-height: 190px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 2px dashed var(--line);
  border-radius: var(--radius);
  color: var(--ink-3);
  cursor: pointer;
  transition: 0.2s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
    background-color: var(--accent-soft);
  }
}

.plus {
  font-size: 30px;
  line-height: 1;
}

.newTitle {
  font-size: 14px;
  font-weight: 500;
}

.newSub {
  font-size: 12px;
}

.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 22px;
}

/* ==================== 圈内治理 ==================== */
.governance {
  margin-bottom: 26px;
  padding: 20px 22px;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.govHead {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.govTitle {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--display);
  font-size: 18px;
  font-weight: 900;
  color: var(--ink);
}

.govCircle {
  padding: 2px 10px;
  border-radius: 999px;
  font-family: var(--body);
  font-size: 11px;
  font-weight: 500;
  background-color: var(--accent-soft);
  color: var(--accent-deep);
}

.govSub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--ink-3);
}

.announcementList {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 60px;
  margin-top: 14px;
}

.announcementItem {
  padding: 12px 14px;
  background-color: #fffdfa;
  border: 1px solid var(--line);
  border-radius: 12px;

  &.pinned {
    background-color: var(--accent-soft);
    border-color: var(--accent);
  }
}

.annTop {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pinTag {
  flex-shrink: 0;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  color: #fff;
  background-color: var(--accent);
}

.annMeta {
  font-size: 12px;
  color: var(--ink-3);
}

.annContent {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
  white-space: pre-wrap;
  word-break: break-word;
}

.memberHead {
  margin-top: 22px;
}

.memberList {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px 18px;
  min-height: 60px;
  margin-top: 14px;
}

.memberItem {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background-color: #fffdfa;
  border: 1px solid var(--line);
  border-radius: 12px;

  &.is-target {
    border-color: var(--accent);
    background-color: var(--accent-soft);
    box-shadow: 0 0 0 2px rgba(201, 111, 59, 0.25);
  }
}

.memberAvatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, var(--accent), var(--gold));
}

.memberInfo {
  flex: 1;
  min-width: 0;

  b {
    display: block;
    overflow: hidden;
    font-size: 13px;
    color: var(--ink);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    display: block;
    font-size: 11px;
    color: var(--ink-3);
  }
}

.roleTag {
  flex-shrink: 0;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  background-color: #f1f1f1;
  color: var(--ink-3);

  &.owner {
    background-color: var(--accent);
    color: #fff;
  }

  &.admin {
    background-color: var(--sage-soft);
    color: #4e6b52;
  }
}

.roleSelect {
  flex-shrink: 0;
  width: 108px;
}

.formTip {
  margin-left: 10px;
  font-size: 12px;
  color: var(--ink-3);
}

@media (max-width: 1280px) {
  .circleGrid {
    grid-template-columns: repeat(2, 1fr);
  }

  .memberList {
    grid-template-columns: 1fr;
  }
}

@include mobile {
  .headRow {
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }

  .pageTitle {
    font-size: 20px;
  }

  .searchInput {
    width: 100%;
  }

  .circleGrid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .circleCard {
    padding: 16px;
  }

  .pager {
    overflow-x: auto;
    padding-bottom: 4px;
  }
}
</style>
