<script setup>
import { ref } from 'vue'
import { Search, Plus } from '@element-plus/icons-vue'
import addForm from './components/addForm.vue'
import circleApi from '@/api/circle.js'

const form = ref({
  name: '',
})

const submitForm = () => {
  console.log(form.value.name)
}

const addFormRef = ref(null)

const openAddCircle = () => {
  addFormRef.value.openAddDialog()
}

// 获取所有圈子
const getAllCircle = (searchValue) => {
  circleApi
    .getAllCircle({
      name: searchValue,
    })
    .then((res) => {
      console.log(res)
    })
}

getAllCircle('')
</script>
<template>
  <div class="fs-circle fs-container-main">
    <div class="circleHeader">
      <el-form :model="form" inline>
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="输入名称查询" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" class="fs-search-btn" :icon="Search" @click="submitForm"
            >查询</el-button
          >
        </el-form-item>
        <el-form-item style="flex: 1; float: right">
          <el-button type="primary" class="fs-add-btn" :icon="Plus" @click="openAddCircle"
            >创建圈子</el-button
          >
        </el-form-item>
      </el-form>
    </div>
    <addForm ref="addFormRef" @submitForm="submitForm"></addForm>
  </div>
</template>

<style scoped lang="scss">
.fs-circle {
  height: 100%;
  background-color: #fff;
  padding: 10px;
}
.circleHeader {
  height: 50px;
}
</style>
