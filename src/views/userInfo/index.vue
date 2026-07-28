<script setup>
import { ref, onMounted, h } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElButton } from 'element-plus'
import GoBack from '@/components/goBack/index.vue'
import fsTable from '@/components/fsTable/index.vue'
import stores from '@/stores/index.js'
import userApi from '@/api/userApi.js'
import { formatDate } from '@/utils/dayjs.js'

const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()

const formRef = ref(null)

const form = ref({
  username: '',
  password: '',
  nickname: '',
  email: '',
  phone: '',
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    // { type: 'email', message: '请输入正确的邮箱格式', trigger: ['blur', 'change'] },
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    // {
    //   pattern: /^1[3-9]\d{9}$/,
    //   message: '请输入正确的手机号格式',
    //   trigger: ['blur', 'change'],
    // },
  ],
}

const imageUrl = ref('')

const handleAvatarSuccess = (response) => {
  if (response.data) {
    imageUrl.value = response.data
    form.value.avatar = response.data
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

const submitForm = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      let data = {
        id: userStore.user.id,
        ...form.value,
      }
      userApi.updateUser(data).then((res) => {
        if (res.code === 200) {
          ElMessage.success('更新成功')
        }
      })
    }
  })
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
    }
    if (user.avatar) {
      imageUrl.value = user.avatar
    }
  }
}

onMounted(() => {
  initUserInfo()
})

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
            action="/api/user/uploadAvatar"
            :headers="{ Authorization: 'Bearer ' + userStore.user.token }"
          >
            <img v-if="imageUrl" :src="imageUrl" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input type="password" v-model="form.password" placeholder="请输入密码" />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="form.nickname" placeholder="请输入昵称" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="submitForm">提交</el-button>
        </el-form-item>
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

.avatar-uploader-icon {
  font-size: 24px;
  color: #8c939d;
}
</style>
