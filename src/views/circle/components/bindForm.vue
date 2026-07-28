<script setup>
import { ref, watch } from 'vue'
import userApi from '@/api/userApi.js'
import bindApi from '@/api/bindApi.js'
import { ElMessage } from 'element-plus'
import stores from '@/stores/index.js'

const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()

const props = defineProps({
  getAllCircle: {
    type: Function,
    default: () => {},
  },
})

const { getAllCircle } = props

let allUser = ref([])
const getAllUser = () => {
  userApi.getAllUser().then((res) => {
    allUser.value = res.data
  })
}

const checkRow = ref(null)
const bindUserVisible = ref(false)
const openBindUserDialog = (row) => {
  bindUserVisible.value = true
  checkRow.value = row
  getAllUser()
  getBindUserList()
}
// 获取绑定用户列表
const getBindUserList = () => {
  bindApi
    .getBindUserList({
      circleId: checkRow.value.id,
    })
    .then((res) => {
      bindUser.value = res.data.map((item) => item.userId)
    })
}

defineExpose({
  openBindUserDialog,
})

const bindUser = ref([])

const submitForm = () => {
  bindApi
    .bindUser({
      circleId: checkRow.value.id,
      userList: bindUser.value,
    })
    .then(() => {
      ElMessage.success('加入成功')
      bindUserVisible.value = false
      bindUser.value = []
      isAllChecked.value = false
      isIndeterminate.value = false
      setTimeout(() => {
        getAllCircle()
        circleStore.getCircleList(userStore.user?.id)
      }, 500)
    })
}

// 全选
const isAllChecked = ref(false)
const isIndeterminate = ref(false)
const handleCheckAllChange = (val) => {
  bindUser.value = val ? allUser.value.map((item) => item.id) : []
  isIndeterminate.value = false
}
// 监听 bindUser 变化
watch(bindUser, (newVal) => {
  const checkedCount = newVal.length
  isAllChecked.value = checkedCount === allUser.value.length
  isIndeterminate.value = checkedCount > 0 && checkedCount < allUser.value.length
})
</script>
<template>
  <el-dialog title="加入用户" v-model="bindUserVisible" width="30%">
    <el-checkbox
      v-model="isAllChecked"
      :indeterminate="isIndeterminate"
      @change="handleCheckAllChange"
    >
      全选
    </el-checkbox>
    <el-checkbox-group v-model="bindUser">
      <el-checkbox v-for="item in allUser" :key="item.id" :label="item.id" :value="item.id">
        {{ item?.nickname || item?.username }}
      </el-checkbox>
    </el-checkbox-group>
    <template #footer>
      <el-button type="primary" @click="submitForm">确定</el-button>
      <el-button @click="bindUserVisible = false">取消</el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss"></style>
