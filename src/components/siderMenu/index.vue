<script setup>
import { homeRoutes } from '@/router/index.js'
import stores from '@/stores/index.js'
import { useRoute } from 'vue-router'
import { computed } from 'vue'
import {
  Bell,
  Calendar,
  ChatDotRound,
  Clock,
  Location,
  MagicStick,
  Picture,
  Shop,
  User,
  UserFilled,
} from '@element-plus/icons-vue'

defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
})

const notificationStore = stores.useNotificationStore()
const route = useRoute()

const iconMap = {
  Bell,
  Calendar,
  ChatDotRound,
  Clock,
  Location,
  MagicStick,
  Picture,
  Shop,
  User,
  UserFilled,
}

// 老友圈：所有成员都可进入查看公告与成员（超管额外可见圈子管理）
if (homeRoutes.find((item) => item.name === 'circle') === undefined) {
  homeRoutes.push({
    name: 'circle',
    showMenu: true,
    pathName: '老友圈',
    icon: 'UserFilled',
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
  <el-menu
    class="fd-menu"
    :class="{ 'is-collapsed': collapsed }"
    :default-active="activeIndex"
    :collapse="collapsed"
    :collapse-transition="false"
    router
  >
    <el-menu-item v-for="item in menuList" :key="item.name" :index="item.name">
      <el-tooltip
        :content="item.pathName"
        placement="right"
        :disabled="!collapsed"
        :show-after="120"
      >
        <span class="menuInner">
          <el-icon class="menuIcon">
            <component :is="iconMap[item.icon] || Location" />
          </el-icon>
          <span v-if="!collapsed" class="menuLabel">{{ item.pathName }}</span>
          <el-badge
            v-if="!collapsed && item.name === 'message' && notificationStore.unreadCount > 0"
            class="menuBadge"
            :value="notificationStore.unreadCount"
            :max="99"
          />
        </span>
      </el-tooltip>
    </el-menu-item>
  </el-menu>
</template>
<style scoped lang="scss">
.fd-menu {
  height: 100%;
  padding: 16px 12px;
  background-color: transparent;
  border-right: none;

  &.is-collapsed {
    padding: 16px 8px;

    :deep(.el-menu-item) {
      padding: 0 !important;
      justify-content: center;
    }
  }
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

.menuInner {
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  gap: 10px;
}

.is-collapsed .menuInner {
  justify-content: center;
  gap: 0;
}

.menuIcon {
  flex: none;
  font-size: 16px;
}

.menuLabel {
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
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
