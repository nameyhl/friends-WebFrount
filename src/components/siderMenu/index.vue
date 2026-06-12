<script setup>
import { homeRoutes } from '@/router/index.js'
import stores from '@/stores/index.js'

const { userStore } = stores
const isSuperAdmin = userStore.isSuperAdmin

console.log(isSuperAdmin)

if (isSuperAdmin && homeRoutes.find((item) => item.name === 'circle') === undefined) {
  homeRoutes.push({
    name: 'circle',
    pathName: '老友圈',
    path: '/circle',
  })
}
</script>

<template>
  <el-menu class="fd-menu" default-active="1" router>
    <el-menu-item v-for="item in homeRoutes" :key="item.name" :index="item.name">{{
      item.pathName
    }}</el-menu-item>
  </el-menu>
</template>
<style scoped lang="scss">
.fd-menu {
  height: 100%;
}
</style>
