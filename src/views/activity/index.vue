<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import addForm from './components/addForm.vue'
import ActivityCard from './components/activityCard.vue'
import ActivityDetail from './components/activityDetail.vue'

import { activityApi } from '@/api/index.js'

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
const handleAdd = async () => {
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
    console.log(res)
    activityList.value = res.data
  })
}

getActivityList()

const viewType = ref('list')
const activityDetail = ref({})
const handleToDetail = (activity) => {
  viewType.value = 'detail'
  activityDetail.value = activity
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
  <div v-if="viewType === 'list'" class="fs-content flex-column activityBox">
    <el-header class="activityHeader">
      <el-row>
        <el-col :span="12">
          <div class="searchBox">
            <el-form :model="searchForm" :inline="true" class="demo-form-inline">
              <el-form-item label="活动名称">
                <el-input v-model="searchForm.activityName" placeholder="请输入活动名称"></el-input>
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="handleSearch">搜索</el-button>
              </el-form-item>
            </el-form>
          </div>
        </el-col>
        <el-col :span="12" style="text-align: right">
          <el-button type="primary" :loading="addLoading" @click="handleAdd">发布活动</el-button>
        </el-col>
      </el-row>
    </el-header>
    <el-main class="flex-1 activityMain">
      <div class="activityMainContent">
        <ActivityCard
          v-for="item in activityList"
          :key="item.id"
          :activity="item"
          @toDetail="handleToDetail"
          @markRead="handleMarkRead"
          @arrive="handleArrive"
        ></ActivityCard>
      </div>
    </el-main>
  </div>
  <div v-else-if="viewType === 'detail'" class="fs-content flex-column activityBox">
    <el-header class="activityHeader">
      <el-row>
        <el-col :span="8" style="text-align: left">
          <el-button type="primary" @click="handleReturn">返回</el-button>
        </el-col>
        <el-col :span="8" style="text-align: center">
          <h2 class="detail-title">{{ activityDetail.name }}</h2>
        </el-col>
        <el-col :span="8" style="text-align: right"> </el-col>
      </el-row>
    </el-header>
    <el-main class="flex-1 activityMain">
      <div class="activityDetailContent">
        <ActivityDetail :activity="activityDetail"></ActivityDetail>
      </div>
    </el-main>
  </div>
  <addForm
    :dialogVisible="dialogVisible"
    :currentLocation="currentLocation"
    @close="handleClose"
    @submit="handleSubmit"
  ></addForm>
</template>
<style scoped>
.activityBox {
  padding: 10px 5px;
}
.activityHeader {
  padding: 0;
  height: 50px;
  line-height: 50px;
}
.activityMain {
  padding: 0;
}
.activityMainContent {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  overflow: auto;
}
</style>
