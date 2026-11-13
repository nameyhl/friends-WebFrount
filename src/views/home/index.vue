<script setup>
import { RouterView, useRoute } from 'vue-router'
import CircleItem from '@/views/home/components/circleItem.vue'
import SiderMenu from '@/components/siderMenu/index.vue'
import BottomTabBar from '@/components/layout/BottomTabBar.vue'
import GlobalSearchDialog from '@/components/GlobalSearchDialog.vue'
import { computed, ref, watch } from 'vue'
import { ArrowDown, Bell, Menu, Search } from '@element-plus/icons-vue'
import stores from '@/stores'
import { useRouter } from 'vue-router'
import { activityApi } from '@/api/index.js'
import { useBreakpoint } from '@/composables/useBreakpoint'
const router = useRouter()

const { isMobile, isCompact, isRail } = useBreakpoint()

const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()
const notificationStore = stores.useNotificationStore()
const pointInteractionStore = stores.usePointInteractionStore()
const route = useRoute()

// 移动端抽屉导航
const navOpen = ref(false)
watch(
  () => route.fullPath,
  () => {
    navOpen.value = false
  },
)

const validHomeRoutes = ['home']
const pageLoading = ref(true)

circleStore
  .getCircleList(userStore.user?.id)
  .then(() => {
    pageLoading.value = false
    notificationStore.fetchUnread()
    notificationStore.fetchSummary()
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

const displayName = computed(
  () => userStore.user?.nickname || userStore.user?.username || '老友',
)
const avatarText = computed(() => displayName.value.slice(0, 1))

const circleOpen = ref(false)
const searchOpen = ref(false)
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
  // 切圈后清空上一个圈子的消息与地点互动计数
  notificationStore.reset()
  pointInteractionStore.reset()
  notificationStore.fetchUnread()
  notificationStore.fetchSummary()
  router.push('/friendsMap')
  circleOpen.value = false
}

// 跨圈未读角标（仅用于圈子选择弹窗）
const unreadMap = computed(() => {
  const map = {}
  notificationStore.summary.forEach((item) => {
    map[item.circleId] = Number(item.unread || 0)
  })
  return map
})

const handleMessageClick = () => {
  if (route.name !== 'message') {
    router.push('/message')
  }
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
      <button
        v-if="isCompact"
        class="nav-toggle"
        type="button"
        aria-label="打开导航"
        @click="navOpen = true"
      >
        <el-icon><Menu /></el-icon>
      </button>
      <div class="brand">
        <div class="brand-mark">友</div>
        <div class="brand-text">
          <b>老友记</b>
          <small>OLD FRIENDS</small>
        </div>
      </div>
      <button class="header-search" type="button" @click="searchOpen = true">
        <el-icon><Search /></el-icon>
        <span class="header-search-text">搜索地点、照片、店铺、活动、成员</span>
      </button>
      <div class="header-center" @click="handleCircleClick">
        <span class="circle-chip">
          {{ circleStore.checkedCircle?.circleName || '默认圈子' }}
        </span>
      </div>
      <div class="header-right">
        <el-badge
          class="bellBadge"
          :value="notificationStore.unreadCount"
          :max="99"
          :hidden="notificationStore.unreadCount === 0"
        >
          <button class="bellBtn" type="button" @click="handleMessageClick">
            <el-icon><Bell /></el-icon>
          </button>
        </el-badge>
        <el-dropdown trigger="click">
          <span class="user-entry">
            <span class="avatar">{{ avatarText }}</span>
            <span class="user-name">{{ displayName }}</span>
            <el-icon class="el-icon--right"><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item v-for="item in itemList" :key="item.label" @click="item.click">
                {{ item.label }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </el-header>
    <el-container class="fd-body-container">
      <el-aside v-if="showLeftMenu && !isCompact" class="fd-sider">
        <SiderMenu :collapsed="isRail" />
      </el-aside>
      <el-main class="fd-main" :class="{ 'is-full': route.name === 'friendsMap' }">
        <RouterView />
      </el-main>
    </el-container>
    <BottomTabBar v-if="isMobile" @more="navOpen = true" />
  </el-container>
  <el-drawer
    v-model="navOpen"
    class="navDrawer"
    direction="ltr"
    size="min(78vw, 320px)"
    :with-header="false"
  >
    <div class="navDrawerInner">
      <div class="navDrawerHead">
        <div class="brand-mark">友</div>
        <div class="brand-text">
          <b>老友记</b>
          <small>OLD FRIENDS</small>
        </div>
      </div>
      <SiderMenu class="navMenu" />
      <div class="navDrawerFoot">
        <button class="navDrawerBtn" type="button" @click="handleUserInfo">个人信息</button>
        <button class="navDrawerBtn is-danger" type="button" @click="handleLogout">
          退出登录
        </button>
      </div>
    </div>
  </el-drawer>
  <GlobalSearchDialog v-model="searchOpen" />
  <el-dialog
    title="选择圈子"
    v-model="circleOpen"
    :width="isMobile ? '86%' : '30%'"
    :fullscreen="isMobile"
    :z-index="10000"
  >
    <div class="circleListBody">
      <CircleItem
        v-for="item in circleStore.circleList"
        :key="item.id"
        :item="item"
        :unread="unreadMap[item.circleId] || 0"
        @joinCircle="handleJoinCircle"
      />
    </div>
  </el-dialog>
</template>
<style scoped lang="scss">
.fd-header {
  height: var(--app-header-h);
  flex: none;
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 0 var(--page-pad);
  background-color: rgba(255, 255, 255, 0.62);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--line);
  color: var(--ink);
}

.nav-toggle {
  flex: none;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 10px;
  background-color: #fff;
  color: var(--ink-2);
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-mark {
  width: 34px;
  height: 34px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  font-family: var(--display);
  font-size: 18px;
  font-weight: 900;
  color: #fff8f0;
  background: linear-gradient(135deg, var(--accent), var(--gold));
  box-shadow: 0 4px 10px rgba(217, 108, 63, 0.32);
}

.brand-text {
  line-height: 1.15;
}

.brand-text b {
  display: block;
  font-family: var(--display);
  font-size: 19px;
  letter-spacing: 3px;
}

.brand-text small {
  font-size: 9px;
  letter-spacing: 2.5px;
  color: var(--ink-3);
}

.header-search {
  flex: none;
  width: 270px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background-color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  color: var(--ink-3);
  cursor: pointer;
  transition: 0.18s;

  .el-icon {
    flex: none;
    font-size: 14px;
  }

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
}

.header-search-text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

@media (max-width: 1180px) {
  .header-search {
    width: 170px;
  }
}

.header-center {
  flex: 1;
  text-align: center;
  cursor: pointer;
}

.circle-chip {
  display: inline-flex;
  align-items: center;
  padding: 4px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  color: #4e6b52;
  background-color: var(--sage-soft);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 14px;
}

.bellBadge :deep(.el-badge__content) {
  border: none;
  background-color: var(--accent);
  font-size: 10px;
}

.bellBtn {
  width: 32px;
  height: 32px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background-color: #fff;
  color: var(--ink-2);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
}

.user-entry {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 13px;
  color: var(--ink-2);
  outline: none;
}

.avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  color: #fff8f0;
  background: linear-gradient(135deg, var(--accent), var(--gold));
}

.el-dropdown {
  color: var(--ink-2);
}

.fd-body-container {
  flex: 1;
  display: flex;
  height: 0;
  min-height: 0;
}

.fd-sider {
  height: 100%;
  width: var(--app-sider-w);
  flex: none;
  background-color: rgba(255, 255, 255, 0.5);
  border-right: 1px solid var(--line);
}

.fd-main {
  height: 100%;
  flex: 1;
  min-width: 0;
  padding: var(--page-pad);
  overflow: hidden;
  background-color: var(--paper);
}

.fd-main.is-full {
  padding: 0;
}

.circleListBody {
  display: flex;
  justify-content: space-between;
}

@include compact {
  .header-center {
    text-align: left;
  }
}

@include mobile {
  .fd-header {
    gap: 8px;
  }

  .brand-text {
    display: none;
  }

  .brand-mark {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    font-size: 17px;
  }

  .header-search {
    flex: none;
    width: 34px;
    height: 34px;
    padding: 0;
    justify-content: center;
  }

  .header-search-text {
    display: none;
  }

  .header-center {
    flex: 1;
    min-width: 0;
    text-align: left;
  }

  .circle-chip {
    max-width: 100%;
    padding: 4px 10px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .header-right {
    gap: 10px;
  }

  .user-name,
  .user-entry .el-icon--right {
    display: none;
  }

  .bellBtn {
    width: 30px;
    height: 30px;
  }

  .circleListBody {
    flex-direction: column;
    gap: 10px;
  }
}

@include touch {
  .header-search:hover,
  .bellBtn:hover,
  .nav-toggle:hover {
    border-color: var(--line);
    color: var(--ink-3);
  }
}
</style>

<style lang="scss">
.navDrawer .el-drawer__body {
  padding: 0;
  background-color: var(--paper);
}

.navDrawerInner {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.navDrawerHead {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 20px 10px;
}

.navDrawerHead .brand-mark {
  width: 34px;
  height: 34px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  font-family: var(--display);
  font-size: 18px;
  font-weight: 900;
  color: #fff8f0;
  background: linear-gradient(135deg, var(--accent), var(--gold));
}

.navDrawerHead .brand-text b {
  display: block;
  font-family: var(--display);
  font-size: 18px;
  letter-spacing: 3px;
  color: var(--ink);
}

.navDrawerHead .brand-text small {
  font-size: 9px;
  letter-spacing: 2.5px;
  color: var(--ink-3);
}

.navDrawerInner .navMenu {
  flex: 1 1 auto;
  height: auto;
  overflow-y: auto;
}

.navDrawerFoot {
  flex: none;
  display: flex;
  gap: 10px;
  padding: 12px 20px calc(16px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--line);
}

.navDrawerBtn {
  flex: 1;
  height: 40px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background-color: #fff;
  color: var(--ink-2);
  font-size: 13px;
  cursor: pointer;

  &.is-danger {
    color: var(--el-color-danger);
    border-color: rgba(192, 69, 58, 0.28);
  }
}
</style>
