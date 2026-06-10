<script setup>

import { ref } from 'vue'

const searchForm = ref({
  province: '',
  city: '',
})


const handleSearch = () => {
  console.log('查询', searchForm.value)
}

const handleReset = () => {
  searchForm.value = {
    province: '',
    city: '',
  }
}

const dialogVisible = ref(false)

const handleUnlock = () => {
  dialogVisible.value = true
}

import AMap from './components/AMap.vue'

</script>
<template>
  <div class="fd-container-main">
    <div class="search-header">
      <el-form :model="searchForm" ref="searchFormRef" label-width="60px" :inline="true">
        <el-form-item label="省份" prop="province">
          <el-input v-model="searchForm.province" placeholder="请输入省份"></el-input>
        </el-form-item>
        <el-form-item label="城市" prop="city">
          <el-input v-model="searchForm.city" placeholder="请输入城市"></el-input>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
      <div class="headerOperation">
        <el-form>
          <el-form-item>
            <el-button type="primary" @click="handleUnlock">解锁</el-button>
          </el-form-item>
        </el-form>
      </div>
    </div>
  </div>
  <el-dialog title="解锁" v-model="dialogVisible" width="50%">
    <AMap />
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="dialogVisible = false">
          确认
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>
<style scoped lang="scss">
.search-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
