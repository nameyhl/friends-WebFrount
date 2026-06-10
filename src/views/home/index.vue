<script setup>
import { RouterView, useRoute } from 'vue-router';
import SiderMenu from '@/components/siderMenu/index.vue';
import { ref, watch } from 'vue'

const route = useRoute()
const routeName = ref(route.name)

// 监听当前路由变化
watch(() => route.name, (newVal) => {
  routeName.value = newVal
})



</script>
<template>
  <el-container class="fd-container flex-column">
    <el-header class="fd-header">
      <el-row>
        <el-col class="header-left" :span="8">
          <h1>老友记</h1>
        </el-col>
        <el-col class="header-center" :span="8">
        </el-col>
        <el-col class="header-right" :span="8">
          用户名
        </el-col>
      </el-row>
    </el-header>
    <el-container class="fd-body-container">
      <el-sider v-if="routeName !== 'friendsMap'" class="fd-sider">
        <SiderMenu />
      </el-sider>
      <el-main class="fd-main ">
        <RouterView />
      </el-main>
    </el-container>
  </el-container>
</template>
<style scoped lang="scss">
.fd-header {
  height: 60px;
  line-height: 60px;
  background-color: #fff;
  padding: 0 40px;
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
}

.header-center {
  text-align: left;
}

.header-right {
  text-align: center;
}

.header-right {
  text-align: right;
}
</style>
