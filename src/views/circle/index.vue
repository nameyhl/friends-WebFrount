<script setup>
import { ref, h } from 'vue'
import { Search, Plus } from '@element-plus/icons-vue'
import addForm from './components/addForm.vue'
import circleApi from '@/api/circle.js'
import FsTable from '@/components/fsTable/index.vue'
import { formatDate } from '@/utils/dayjs.js'
import { ElButton } from 'element-plus'
import bindForm from './components/bindForm.vue'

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

const circleList = ref([])
const tableLoading = ref(false)
const page = ref(1)
const size = ref(10)
const total = ref(0)
// 获取所有圈子
const getAllCircle = (searchValue) => {
  tableLoading.value = true
  circleApi
    .getAllCircle({
      name: searchValue,
      page: page.value,
      size: size.value,
    })
    .then((res) => {
      console.log(res)
      circleList.value = res.data.circles
      total.value = res.data.total
      tableLoading.value = false
    })
}

const circleColumns = ref([
  {
    prop: 'name',
    label: '名称',
  },
  {
    prop: 'description',
    label: '描述',
  },
  {
    prop: 'nickname',
    label: '创建人名称',
  },
  {
    prop: 'createdAt',
    label: '创建时间',
    render: (row) => {
      return formatDate(row.createdAt)
    },
  },
  {
    prop: 'userNumber',
    label: '用户数',
  },
  {
    prop: 'id',
    label: '操作',
    render: (row) => {
      return h(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'center',
          },
        },
        [
          h(
            ElButton,
            {
              type: 'danger',
              size: 'small',
              onClick: () => {
                sureDeleteCircle(row)
              },
            },
            '删除',
          ),
          h(
            ElButton,
            {
              type: 'info',
              size: 'small',
              onClick: () => {
                openBindUserDialog(row)
              },
            },
            '加入用户',
          ),
        ],
      )
    },
  },
])

import { ElMessage, ElMessageBox } from 'element-plus'

const deleteCircle = (id) => {
  circleApi.deleteCircle(id).then(() => {
    ElMessage.success('删除成功')
    getAllCircle('')
  })
}

const sureDeleteCircle = (row) => {
  ElMessageBox.confirm(`确认删除圈子${row.name}？`, '警告', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => {
    deleteCircle(row.id)
  })
}
getAllCircle('')

// 获取所有用户
const bindFormRef = ref(null)
// 打开加入用户弹窗
const openBindUserDialog = (row) => {
  bindFormRef.value.openBindUserDialog(row)
}

const sizeChange = (val) => {
  size.value = val
  page.value = 1
  getAllCircle('')
}

const pageChange = (val) => {
  page.value = val
  getAllCircle('')
}
</script>
<template>
  <div class="fs-circle flex-column fs-container-main">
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

    <div class="flex-1 circleTable">
      <FsTable
        :loading="tableLoading"
        :data="circleList"
        :columns="circleColumns"
        :pagination="{
          page: page,
          size: size,
          total: total,
          currentSizeChange: sizeChange,
          currentPageChange: pageChange,
        }"
      ></FsTable>
    </div>
    <addForm ref="addFormRef" :getAllCircle="getAllCircle"></addForm>
    <bindForm ref="bindFormRef" :getAllCircle="getAllCircle"></bindForm>
  </div>
</template>

<style scoped lang="scss">
.fs-circle {
  height: 100%;
  background-color: #fff;
  padding: 10px;
  overflow: hidden;
}
.circleHeader {
  height: 50px;
}
.circleTable {
  overflow: hidden;
}
</style>
