<script setup>
import { ref, watch } from 'vue'
import { ArrowLeft, Search } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useRoute } from 'vue-router'
import addForm from './components/addForm.vue'
import ActivityCard from './components/activityCard.vue'
import ActivityDetail from './components/activityDetail.vue'
import DesktopOnlyTip from '@/components/DesktopOnlyTip.vue'
import { useDesktopOnly } from '@/composables/useDesktopOnly'

import { activityApi } from '@/api/index.js'

const route = useRoute()

const {
  open: l3Open,
  feature: l3Feature,
  guard: guardL3,
  proceed: l3Proceed,
} = useDesktopOnly()

const searchForm = ref({
  activityName: '',
})
const handleSearch = () => {
  console.log(searchForm.value)
}
const dialogVisible = ref(false)
const currentLocation = ref('')

const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('您的浏览器不支持定位功能'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc = position.coords.longitude + ',' + position.coords.latitude
        resolve(loc)
      },
      (error) => {
        reject(error)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  })
}

const addLoading = ref(false)
const handleAdd = () => {
  guardL3('发布活动', async () => {
    if (addLoading.value) return
    addLoading.value = true
    try {
      const loc = await getCurrentLocation()
      currentLocation.value = loc
      dialogVisible.value = true
    } catch (error) {
      console.error('获取定位失败:', error)
      ElMessage.error('获取定位失败，无法发布活动，请检查浏览器定位权限')
    } finally {
      addLoading.value = false
    }
  })
}
const handleClose = () => {
  dialogVisible.value = false
}
const handleSubmit = (form) => {
  let formData = new FormData()
  for (let key in form) {
    if (key == 'activityTime') {
      formData.append('startTime', form[key][0])
      formData.append('endTime', form[key][1])
    } else if (key == 'invitees') {
      formData.append('invitees', form[key].join(','))
    } else {
      formData.append(key, form[key])
    }
  }
  activityApi
    .createActivity(formData)
    .then(() => {
      ElMessage.success('活动发布成功')
    })
    .catch(() => {
      ElMessage.error('活动发布失败')
    })
    .finally(() => {
      handleClose()
      getActivityList()
    })
}

// 获取活动列表
const activityList = ref([])
const getActivityList = () => {
  activityApi.getActivityList().then((res) => {
    activityList.value = res.data || []
    applyActivityDeepLink()
  })
}

// 消息中心深链：打开指定活动详情
const applyActivityDeepLink = () => {
  const activityId = route.query.activityId
  if (!activityId) return
  const target = activityList.value.find((item) => String(item.id) === String(activityId))
  if (target) {
    handleToDetail(target)
  } else {
    ElMessage.warning('该活动不存在或已结束')
  }
}

getActivityList()

watch(
  () => route.query.activityId,
  (activityId) => {
    if (activityId) applyActivityDeepLink()
  },
)

const viewType = ref('list')
const activityDetail = ref({})
const handleToDetail = async (activity) => {
  viewType.value = 'detail'
  activityDetail.value = activity
  try {
    // A19 详情：补齐 creatorName/photoCount/mapPointId 等派生字段
    const res = await activityApi.getActivityDetail(activity.id)
    if (
      res?.code === 200 &&
      res.data &&
      viewType.value === 'detail' &&
      String(activityDetail.value.id) === String(activity.id)
    ) {
      activityDetail.value = { ...activity, ...res.data }
    }
  } catch (err) {
    // 详情失败时保留列表数据，基础信息仍可展示
    console.error('获取活动详情失败:', err)
  }
}

const handleReturn = () => {
  viewType.value = 'list'
}

const handleMarkRead = (id) => {
  activityApi.markRead(id).then(() => {
    getActivityList()
  })
}
const handleArrive = (id) => {
  activityApi.arrive(id).then(() => {
    getActivityList()
  })
}
</script>
<template>
  <div v-if="viewType === 'list'" class="activityView flex-column">
    <div class="headRow">
      <div>
        <div class="pageTitle">活动</div>
        <div class="pageSub">发起聚会、报名跟进，好事不容错过</div>
      </div>
      <div class="spacer"></div>
      <el-input
        v-model="searchForm.activityName"
        class="searchInput"
        placeholder="搜索活动名称"
        clearable
        @keyup.enter="handleSearch"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-button type="primary" :loading="addLoading" @click="handleAdd">
        ＋ 发布活动
      </el-button>
    </div>

    <div class="activityList flex-1">
      <div class="activityGrid">
        <ActivityCard
          v-for="item in activityList"
          :key="item.id"
          :activity="item"
          @toDetail="handleToDetail"
          @markRead="handleMarkRead"
          @arrive="handleArrive"
        ></ActivityCard>

        <div class="newAct" @click="handleAdd">
          <div class="plus">＋</div>
          <div class="newTitle">发布一个新活动</div>
          <div class="newSub">选个日子，把大家聚起来</div>
        </div>
      </div>
    </div>

    <addForm
      :dialogVisible="dialogVisible"
      :currentLocation="currentLocation"
      @close="handleClose"
      @submit="handleSubmit"
    ></addForm>

    <DesktopOnlyTip v-model="l3Open" :feature="l3Feature" @continue="l3Proceed" />
  </div>

  <div v-else-if="viewType === 'detail'" class="activityView flex-column">
    <div class="detailBar">
      <button class="backBtn" @click="handleReturn">
        <el-icon><ArrowLeft /></el-icon>返回
      </button>
      <div class="detailTitle">{{ activityDetail.name }}</div>
    </div>
    <div class="detailScroll flex-1">
      <ActivityDetail :activity="activityDetail"></ActivityDetail>
    </div>
  </div>
</template>
<style scoped lang="scss">
.activityView {
  height: 100%;
  overflow: hidden;
}

.headRow {
  display: flex;
  align-items: flex-end;
  gap: 12px;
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

.searchInput {
  width: 220px;
}

.activityList {
  overflow-y: auto;
  padding: 2px 4px 4px 0;
}

.activityGrid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
}

.newAct {
  min-height: 200px;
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

.detailBar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-bottom: 18px;
  flex-shrink: 0;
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

.detailTitle {
  font-family: var(--display);
  font-size: 22px;
  font-weight: 900;
  letter-spacing: 1px;
  color: var(--ink);
}

.detailScroll {
  overflow-y: auto;
  padding-right: 4px;
}

@media (max-width: 1280px) {
  .activityGrid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@include compact {
  .searchInput {
    width: 160px;
  }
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

  .searchInput {
    width: 100%;
  }

  .activityGrid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .newAct {
    min-height: 120px;
  }

  .detailBar {
    flex-wrap: wrap;
    gap: 8px;
    padding-bottom: 12px;
  }

  .detailTitle {
    font-size: 18px;
  }
}
</style>
