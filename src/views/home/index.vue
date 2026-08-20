<script setup>
import { RouterView, useRoute } from 'vue-router'
import CircleItem from '@/views/home/components/circleItem.vue'
import SiderMenu from '@/components/siderMenu/index.vue'
import { computed, ref } from 'vue'
import stores from '@/stores'
import { useRouter } from 'vue-router'
import { activityApi } from '@/api/index.js'
const router = useRouter()

const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()
const route = useRoute()

//

const validHomeRoutes = ['home']
const pageLoading = ref(true)

circleStore
  .getCircleList(userStore.user?.id)
  .then(() => {
    pageLoading.value = false
  })
  .catch((err) => {
    pageLoading.value = false
    if (err.code === 401) {
      router.push('/login')
    } else {
      if (userStore.user?.isSuperAdmin) {
        router.push('/circle')
      } else {
        router.push('/noCircle')
      }
    }
  })

if (validHomeRoutes.includes(route.name)) {
  router.push('/friendsMap')
}

const showLeftMenu = computed(() => {
  return route.name !== 'userInfo' && route.name !== 'friendsMap'
})

const circleOpen = ref(false)
// 点击圈子
const handleCircleClick = () => {
  circleOpen.value = true
}
// 点击加入圈子
const handleJoinCircle = (item) => {
  if (circleStore.checkedCircle?.id === item.id) {
    return
  }
  circleStore.setCheckedCircle(item)
  router.push('/friendsMap')
  circleOpen.value = false
}

const handleLogout = () => {
  circleStore.clear()
  userStore.logout()
  router.push('/login')
}
const handleUserInfo = () => {
  router.push('/userInfo')
}
const itemList = [
  {
    label: '个人信息',
    click: handleUserInfo,
  },
  {
    label: '退出登录',
    click: handleLogout,
  },
]

import { ElNotification } from 'element-plus'
import { h } from 'vue'

// 前往活动路由
const handleActivityClick = () => {
  // 判断当前路由
  if (route.name !== 'activity') {
    router.push(`/activity`)
  }
}

// 获取所有未读活动
const unreadActivityList = ref([])
const getUnreadActivityList = () => {
  activityApi.getUnreadActivityList().then((res) => {
    console.log(res)
    unreadActivityList.value = res.data
    if (unreadActivityList.value.length > 0) {
      ElNotification({
        message: h('div', null, [
          unreadActivityList.value.map((item) => {
            return h(
              'span',
              {
                style: 'color: teal;cursor: pointer',
                onClick: () => handleActivityClick(item),
              },
              item,
            )
          }),
          h('span', null, '暂时未读'),
        ]),
        type: 'info',
      })
    }
  })
}

getUnreadActivityList()
</script>
<template>
  <el-container class="fs-container flex-column" v-loading="pageLoading">
    <el-header class="fd-header">
      <el-row>
        <el-col class="header-left" :span="8">
          <h1>老友记</h1>
        </el-col>
        <el-col class="header-center" @click="handleCircleClick" :span="8">
          {{ circleStore.checkedCircle?.circleName || '默认圈子' }}
        </el-col>
        <el-col class="header-right" :span="8">
          <el-dropdown trigger="click" style="height: 100%; line-height: 60px">
            <span class="el-dropdown-link">
              <span style="cursor: pointer">{{
                userStore.user?.nickname || userStore.user?.username
              }}</span>
              <el-icon class="el-icon--right"><arrow-down /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="item in itemList" :key="item.label" @click="item.click">
                  {{ item.label }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </el-col>
      </el-row>
    </el-header>
    <el-container class="fd-body-container">
      <el-sider v-if="showLeftMenu" class="fd-sider">
        <SiderMenu />
      </el-sider>
      <el-main class="fd-main">
        <RouterView />
      </el-main>
    </el-container>
  </el-container>
  <el-dialog title="选择圈子" v-model="circleOpen" width="30%" z-index="10000">
    <div class="circleListBody">
      <CircleItem
        v-for="item in circleStore.circleList"
        :key="item.id"
        :item="item"
        @joinCircle="handleJoinCircle"
      />
    </div>
  </el-dialog>
</template>
<style scoped lang="scss">
.fd-header {
  height: 60px;
  line-height: 60px;
  background-color: var(--el-color-primary);
  padding: 0 40px;
  color: #fff;
}

.el-dropdown {
  color: #fff;
}

.fd-body-container {
  flex: 1;
  display: flex;
  height: 0;
}

.fd-sider {
  height: 100%;
  width: 250px;
  background-color: #fff;
}

.fd-main {
  height: 100%;
  padding: 10px;
  overflow: hidden;
  width: calc(100% - 250px);
}

.header-center {
  text-align: center;
  cursor: pointer;
}

.header-right {
  text-align: center;
}

.header-right {
  text-align: right;
}
.circleListBody {
  display: flex;
  justify-content: space-between;
}
</style>
