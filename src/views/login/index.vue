<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import stores from '@/stores'

const userStore = stores.useUserStore()

const router = useRouter()

const formRef = ref(null)
const form = ref({
  username: '',
  password: '',
})
const rules = ref({
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  code: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
})
import { ElMessage } from 'element-plus'
import userApi from '@/api/userApi'
const submitForm = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      userApi
        .login(form.value)
        .then((res) => {
          console.log(res)
          userStore.login(res.data)
          router.push('/')
        })
        .catch((err) => {
          ElMessage.error(err.message)
        })
    } else {
      console.log('登录失败')
    }
  })
}
</script>
<template>
  <div class="loginBody fs-container">
    <div class="loginBox">
      <div class="loginFormTitle">
        <h1>好久不见</h1>
      </div>
      <div class="loginForm">
        <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input v-model="form.password" type="password" placeholder="请输入密码" />
          </el-form-item>
          <el-form-item label="验证码" prop="code">
            <el-row :gutter="15">
              <el-col :span="14">
                <el-input v-model="form.code" placeholder="请输入验证码" />
              </el-col>
              <el-col :span="10">
                <el-button type="primary" @click="getVerifyCode"> 获取验证码 </el-button>
              </el-col>
            </el-row>
          </el-form-item>
          <div class="flex-1">
            <el-button type="primary" @click="submitForm" style="width: 50%">登录</el-button>
          </div>
        </el-form>
      </div>
    </div>
  </div>
</template>
<style scoped lang="scss">
.loginBody {
  height: 100%;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.loginBox {
  width: 400px;
  height: 320px;
  background-color: #fff;
  border-radius: 10px;
}

.loginFormTitle {
  height: 50px;
  line-height: 50px;
  text-align: center;
  padding: 20px 0;
  border-bottom: 1px solid #ccc;
}

.loginForm {
  text-align: center;
  padding-top: 20px;
}
</style>
