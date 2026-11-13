<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ChatDotRound, Clock, Location, MoreFilled, Picture } from '@element-plus/icons-vue'
import stores from '@/stores/index.js'

const emit = defineEmits(['more'])
const route = useRoute()
const notificationStore = stores.useNotificationStore()

const tabs = [
  { name: 'friendsMap', label: '地图', path: '/friendsMap', icon: Location },
  { name: 'imgStore', label: '相册', path: '/imgStore', icon: Picture },
  { name: 'timeRecall', label: '回忆', path: '/timeRecall', icon: Clock },
  { name: 'chatHome', label: '聊天', path: '/chatHome', icon: ChatDotRound },
]

const isMoreActive = computed(() => !tabs.some((tab) => tab.name === route.name))
</script>

<template>
  <nav class="bottomTab" aria-label="主导航">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.name"
      :to="tab.path"
      class="tabItem"
      :class="{ active: route.name === tab.name }"
      :aria-current="route.name === tab.name ? 'page' : undefined"
    >
      <el-icon class="tabIcon"><component :is="tab.icon" /></el-icon>
      <span class="tabLabel">{{ tab.label }}</span>
    </RouterLink>
    <button
      class="tabItem"
      type="button"
      :class="{ active: isMoreActive }"
      aria-label="更多功能"
      @click="emit('more')"
    >
      <el-badge
        class="moreBadge"
        :value="notificationStore.unreadCount"
        :max="99"
        :hidden="notificationStore.unreadCount === 0"
      >
        <el-icon class="tabIcon"><MoreFilled /></el-icon>
      </el-badge>
      <span class="tabLabel">更多</span>
    </button>
  </nav>
</template>
<style scoped lang="scss">
.bottomTab {
  flex: none;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  height: var(--app-tabbar-h);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  box-sizing: content-box;
  background-color: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(10px);
  border-top: 1px solid var(--line);
  z-index: 900;
}

.tabItem {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border: none;
  background: transparent;
  color: var(--ink-3);
  font-size: 10px;
  letter-spacing: 1px;
  text-decoration: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: color 0.18s;

  &:active {
    background-color: var(--accent-soft);
  }

  &.active {
    color: var(--accent-deep);
    font-weight: 600;

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 50%;
      width: 22px;
      height: 3px;
      border-radius: 0 0 3px 3px;
      background-color: var(--accent);
      transform: translateX(-50%);
    }
  }
}

.tabIcon {
  font-size: 20px;
}

.tabLabel {
  line-height: 1;
}

.moreBadge :deep(.el-badge__content) {
  border: none;
  background-color: var(--accent);
  font-size: 10px;
  transform: scale(0.86) translate(70%, -30%);
}
</style>
