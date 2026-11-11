<script setup>
import { homeRoutes } from '@/router/index.js'
import stores from '@/stores/index.js'
import { useRoute } from 'vue-router'
import { computed } from 'vue'

const notificationStore = stores.useNotificationStore()
const route = useRoute()

// 老友圈：所有成员都可进入查看公告与成员（超管额外可见圈子管理）
if (homeRoutes.find((item) => item.name === 'circle') === undefined) {
  homeRoutes.push({
    name: 'circle',
    showMenu: true,
    pathName: '老友圈',
    path: '/circle',
  })
}

const menuList = computed(() => {
  return homeRoutes.filter((item) => item.showMenu)
})

// 根据当前路由判断选中哪个目录
const activeIndex = computed(() => {
  const currentRoute = homeRoutes.find((item) => item.path === route.path)
  return currentRoute ? currentRoute.name : '1'
})
</script>

<template>
  <el-menu class="fd-menu" :default-active="activeIndex" router>
    <el-menu-item v-for="item in menuList" :key="item.name" :index="item.name">
      <span class="menuLabel">{{ item.pathName }}</span>
      <el-badge
        v-if="item.name === 'message' && notificationStore.unreadCount > 0"
        class="menuBadge"
        :value="notificationStore.unreadCount"
        :max="99"
      />
    </el-menu-item>
  </el-menu>
</template>
<style scoped lang="scss">
.fd-menu {
  height: 100%;
  padding: 16px 12px;
  background-color: transparent;
  border-right: none;
}

:deep(.el-menu-item) {
  height: 42px;
  line-height: 42px;
  margin-bottom: 4px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 1px;
  color: var(--ink-2);
}

:deep(.el-menu-item:hover) {
  background-color: #fff;
  color: var(--ink);
}

:deep(.el-menu-item.is-active) {
  background-color: var(--ink);
  color: #fff6ec;
}

:deep(.el-menu-item.is-active:hover) {
  background-color: var(--ink);
  color: #fff6ec;
}

.menuLabel {
  flex: 1;
}

.menuBadge {
  margin-left: 6px;
}

.menuBadge :deep(.el-badge__content) {
  border: none;
  background-color: var(--accent);
  font-size: 10px;
}
</style>
