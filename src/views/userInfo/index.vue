<script setup>
import { ref, onMounted, h } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElButton } from 'element-plus'
import GoBack from '@/components/goBack/index.vue'
import fsTable from '@/components/fsTable/index.vue'
import stores from '@/stores/index.js'
import userApi from '@/api/userApi.js'
import { formatDate } from '@/utils/dayjs.js'
import bindApi from '@/api/bindApi.js'

const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()

const autoStyle = ['酸', '甜', '苦', '辣']

// 是否处在编辑状态
const isEdit = ref(true)
const submitLoading = ref(false)
const unbindLoading = ref(false)

// 重置表单
const resetForm = () => {
  isEdit.value = true
}

// 切换编辑状态
const toEdit = () => {
  isEdit.value = false
}

const formRef = ref(null)

const form = ref({
  username: '',
  password: '',
  nickname: '',
  email: '',
  phone: '',
  selfStyle: [],
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  email: [{ required: true, message: '请输入邮箱', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
}

const imageUrl = ref('')

const handleAvatarSuccess = (res) => {
  if (res.code === 200) {
    refreshUserInfo(res.data)
    ElMessage.success('更换头像成功')
  }
}

const beforeAvatarUpload = (file) => {
  const isJPG = file.type === 'image/jpeg' || file.type === 'image/png'
  const isLt2M = file.size / 1024 / 1024 < 2

  if (!isJPG) {
    ElMessage.error('头像只能上传 JPG 或 PNG 格式!')
  }
  if (!isLt2M) {
    ElMessage.error('头像大小不能超过 2MB!')
  }
  return isJPG && isLt2M
}

const submitForm = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    let data = {
      id: userStore.user.id,
      ...form.value,
      selfStyle: form.value?.selfStyle.join(','),
    }
    // 密码为空时，不更新密码
    if (userStore.user.password == data.password) {
      delete data.password
    }

    const res = await userApi.updateUser(data)
    if (res.code === 200) {
      ElMessage.success('更新成功')
      refreshUserInfo(res.data)
    }
  } catch (err) {
    ElMessage.error(err.message || '更新失败')
  } finally {
    submitLoading.value = false
  }
}

const refreshUserInfo = (data) => {
  // 修改store信息
  userStore.login({
    ...userStore.user,
    ...data,
  })
  initUserInfo()
}

const initUserInfo = () => {
  const user = userStore.user
  if (user) {
    form.value = {
      username: user.username || '',
      password: user.password || '',
      nickname: user.nickname || '',
      email: user.email || '',
      phone: user.phone || '',
      selfStyle: user.selfStyle?.split(',') || [],
    }
    if (user.avatar) {
      imageUrl.value = user.avatar
    }
  }
}

onMounted(() => {
  initUserInfo()
})

const getOutCircle = async (row) => {
  unbindLoading.value = true
  try {
    const res = await bindApi.unBindUser(row.id)
    if (res.code === 200) {
      ElMessage.success('解绑成功')
      // 重新获取圈子
      await circleStore.getCircleList(userStore.user.id)
    }
  } catch (err) {
    ElMessage.error(err.message || '解绑失败')
  } finally {
    unbindLoading.value = false
  }
}

const columns = ref([
  {
    prop: 'circleName',
    label: '名称',
  },
  {
    prop: 'circleDescription',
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
              loading: unbindLoading.value,
              onClick: () => {
                getOutCircle(row)
              },
            },
            '退出',
          ),
        ],
      )
    },
  },
])
</script>
<template>
  <div class="fs-userInfo flex-column">
    <el-header class="fs-header">
      <GoBack />
    </el-header>
    <el-main class="userInfo-main flex-1 flex-column">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="120px">
        <el-form-item>
          <el-upload
            class="avatar-uploader"
            :show-file-list="false"
            :on-success="handleAvatarSuccess"
            :before-upload="beforeAvatarUpload"
            accept="image/jpeg, image/png"
            :disabled="isEdit"
            action="/api/user/uploadAvatar"
            :headers="{ Authorization: 'Bearer ' + userStore.user?.token }"
          >
            <img v-if="imageUrl" :src="imageUrl" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        <el-form-item label="用户名" prop="username">
          <el-input :disabled="isEdit" v-model="form.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            :disabled="isEdit"
            type="password"
            v-model="form.password"
            placeholder="请输入密码"
          />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input :disabled="isEdit" v-model="form.nickname" placeholder="请输入昵称" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input :disabled="isEdit" v-model="form.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input :disabled="isEdit" v-model="form.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="口味爱好" prop="selfStyle">
          <el-select
            :disabled="isEdit"
            v-model="form.selfStyle"
            multiple
            filterable
            allow-create
            default-first-option
            :reserve-keyword="false"
            placeholder="请选择或输入口味爱好"
          >
            <el-option v-for="item in autoStyle" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <div v-if="!isEdit" class="footerBtn">
          <el-button type="info" @click="resetForm">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitForm">提交</el-button>
        </div>
        <div v-else class="footerBtn">
          <el-button type="primary" @click="toEdit">修改</el-button>
        </div>
      </el-form>
      <div class="fsTable-wrapper">
        <fsTable :data="circleStore.circleList" :columns="columns" />
      </div>
    </el-main>
  </div>
</template>
<style scoped lang="scss">
.fs-userInfo {
  box-sizing: border-box;
  padding: 10px;
  width: 80%;
  margin: 0 auto;
  height: 100%;
  background-color: #fff;
}
.fs-header {
  height: 50px;
  line-height: 50px;
  padding: 0;
}

.userInfo-main {
  overflow: hidden;
  padding: 0;
}

.fsTable-wrapper {
  flex: 1;
  overflow: hidden;
  min-height: 0;
}

.avatar-uploader {
  margin: 0 auto;
  :deep(.el-upload) {
    border: 1px dashed var(--el-border-color);
    border-radius: 6px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    width: 80px;
    height: 80px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: var(--el-transition);

    &:hover {
      border-color: var(--el-color-primary);
    }
  }
}

.avatar {
  width: 80px;
  height: 80px;
  display: block;
  object-fit: cover;
}

.footerBtn {
  display: flex;
  justify-content: center;
}

.avatar-uploader-icon {
  font-size: 24px;
  color: #8c939d;
}
</style>
