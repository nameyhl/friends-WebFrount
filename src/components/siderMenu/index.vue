<script setup>
import { homeRoutes } from '@/router/index.js'
import stores from '@/stores/index.js'
import { useRoute } from 'vue-router'
import { computed } from 'vue'

const userStore = stores.useUserStore()
const route = useRoute()

const isSuperAdmin = userStore.isSuperAdmin

if (isSuperAdmin && homeRoutes.find((item) => item.name === 'circle') === undefined) {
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
    <el-menu-item v-for="item in menuList" :key="item.name" :index="item.name">{{
      item.pathName
    }}</el-menu-item>
  </el-menu>
</template>
<style scoped lang="scss">
.fd-menu {
  height: 100%;
}
</style>
