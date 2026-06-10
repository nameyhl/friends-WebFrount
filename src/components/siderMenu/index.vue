<script setup>
import { homeRoutes } from '@/router/index.js'
</script>

<template>
  <el-menu class="fd-menu" default-active="1" router>
    <el-menu-item v-for="item in homeRoutes" :key="item.name" :index="item.name">{{ item.pathName }}</el-menu-item>
  </el-menu>
</template>
<style scoped lang="scss">
.fd-menu {
  height: 100%;
}
</style>
