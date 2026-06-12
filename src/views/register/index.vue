<script setup>
import { ref } from 'vue'
import userApi from '@/api/userApi'

const formRef = ref(null)
const form = ref({
  username: '',
  password: '',
})
const rules = ref({
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  confirmPassword: [
    {
      validator: (rule, value, callback) => {
        if (value !== form.value.password) {
          callback(new Error('两次密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
})

const submitForm = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      delete form.value.confirmPassword
      userApi.register(form.value).then((res) => {
        console.log(res)
      })
    } else {
      console.log('注册失败')
    }
  })
}
</script>
<template>
  <div class="loginBody fs-container">
    <div class="loginBox">
      <div class="loginFormTitle">
        <h1>欢迎加入我的老友记</h1>
      </div>
      <div class="loginForm">
        <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input v-model="form.password" type="password" placeholder="请输入密码" />
          </el-form-item>
          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input v-model="form.confirmPassword" type="password" placeholder="请确认密码" />
          </el-form-item>
          <div class="flex-1">
            <el-button type="primary" @click="submitForm" style="width: 50%">注册</el-button>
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
