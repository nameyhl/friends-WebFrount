<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import userApi from '@/api/userApi'

const router = useRouter()

const formRef = ref(null)
const form = ref({
  username: '',
  password: '',
  confirmPassword: '',
})
const rules = ref({
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
  confirmPassword: [
    {
      validator: (rule, value, callback) => {
        if (!value) {
          callback(new Error('请再次输入密码'))
        } else if (value !== form.value.password) {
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
      const payload = { username: form.value.username, password: form.value.password }
      userApi.register(payload).then(() => {
        ElMessage.success('注册成功，去登录吧')
        router.push('/login')
      })
    }
  })
}
</script>
<template>
  <div class="loginBody fs-container">
    <div class="deco d1"></div>
    <div class="deco d2"></div>
    <div class="loginBox">
      <div class="loginFormTitle">
        <div class="mark">友</div>
        <h1>欢迎加入老友记</h1>
        <p>建一个圈子，把朋友们装进来</p>
      </div>
      <div class="loginForm">
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @keyup.enter="submitForm"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码（至少 6 位）"
              show-password
            />
          </el-form-item>
          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input
              v-model="form.confirmPassword"
              type="password"
              placeholder="请再次输入密码"
              show-password
            />
          </el-form-item>
          <el-button type="primary" class="submitBtn" @click="submitForm">注 册</el-button>
        </el-form>
        <div class="footLinks">
          <span>已有账号？<router-link class="link" to="/login">返回登录</router-link></span>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped lang="scss">
.loginBody {
  position: relative;
  height: 100%;
  width: 100%;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: var(--paper);
  overflow: hidden;
}

.deco {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.5;
  pointer-events: none;
}

.d1 {
  width: 380px;
  height: 380px;
  background: #b9d4bc;
  top: -120px;
  left: -80px;
  animation: drift 12s ease-in-out infinite alternate;
}

.d2 {
  width: 320px;
  height: 320px;
  background: #f6c67b;
  bottom: -100px;
  right: -60px;
  animation: drift 12s ease-in-out infinite alternate;
  animation-delay: -6s;
}

.loginBox {
  position: relative;
  z-index: 1;
  width: 400px;
  max-width: calc(100vw - 32px);
  padding: 40px 38px 32px;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: 18px;
  box-shadow: var(--shadow);
}

@include mobile {
  .loginBox {
    padding: 28px 22px 24px;
    border-radius: 16px;
  }
}

.loginFormTitle {
  text-align: center;
  margin-bottom: 26px;
}

.mark {
  width: 56px;
  height: 56px;
  margin: 0 auto 16px;
  border-radius: 18px;
  background: linear-gradient(135deg, var(--sage), var(--gold));
  color: #fff;
  font-family: var(--display);
  font-weight: 900;
  font-size: 28px;
  display: grid;
  place-items: center;
  box-shadow: 0 10px 22px rgba(122, 158, 126, 0.35);
}

.loginFormTitle h1 {
  font-size: 26px;
  font-weight: 900;
  letter-spacing: 2px;
  color: var(--ink);
}

.loginFormTitle p {
  margin-top: 8px;
  font-size: 13px;
  letter-spacing: 1px;
  color: var(--ink-3);
}

.submitBtn {
  width: 100%;
  height: 44px;
  margin-top: 4px;
  border-radius: 12px;
  font-size: 15px;
  letter-spacing: 4px;
}

.footLinks {
  text-align: center;
  margin-top: 20px;
  font-size: 13px;
  color: var(--ink-2);
}

.link {
  color: var(--accent);
  text-decoration: none;
  font-weight: 500;
}

.link:hover {
  text-decoration: underline;
}

@keyframes drift {
  to {
    transform: translate(40px, 30px) scale(1.1);
  }
}
</style>
