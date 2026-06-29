<script setup>
import { ElMessage } from 'element-plus'
import { ref, toRefs } from 'vue'
import circleApi from '@/api/circle'
import stores from '@/stores'
const userStore  = stores.useUserStore()
const dialogVisible = ref(false)
const form = ref({
  name: '',
  description: '',
})

const props = defineProps({
  getAllCircle: {
    type: Function,
    default: () => {},
  },
})

const { getAllCircle } = toRefs(props)

const addRules = ref({
  name: [{ required: true, message: '请输入圈名', trigger: 'blur' }],
})

const openAddDialog = () => {
  dialogVisible.value = true
}

const formRef = ref(null)

const submitForm = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      console.log(userStore)
      let data = {
        creator: userStore.user.id,
        ...form.value,
      }
      circleApi.createCircle(data).then(() => {
        getAllCircle.value()
        formRef.value.resetFields()
        dialogVisible.value = false
        ElMessage.success('创建成功')
      }).catch(() => {
        ElMessage.error('创建失败')
      })
    } else {
      ElMessage.error('圈名不能为空')
      return
    }
  })
}

// 暴露方法到父组件
defineExpose({
  openAddDialog,
})

const closeAddDialog = () => {
  dialogVisible.value = false
  formRef.value.resetFields()
}
</script>

<template>
  <el-dialog title="创建圈子" :before-close="closeAddDialog" v-model="dialogVisible" width="30%">
    <el-form :model="form" :rules="addRules" ref="formRef" label-width="100px">
      <el-form-item label="圈名" prop="name">
        <el-input v-model="form.name" placeholder="请输入圈名" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          type="textarea"
          maxlength="200"
          v-model="form.description"
          placeholder="请输入描述"
          show-word-limit
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="closeAddDialog">取消</el-button>
      <el-button type="primary" @click="submitForm">创建</el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss"></style>
