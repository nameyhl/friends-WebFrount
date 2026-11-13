<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import stores from '@/stores'
import userApi from '@/api/userApi'

const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()

const router = useRouter()

const formRef = ref(null)
const form = ref({
  username: '',
  password: '',
  code: '',
})
const rules = ref({
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  code: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
})

const loginLoading = ref(false)

// 后端暂未接入短信服务，这里本地生成四位码回填，保证按钮可用
const getVerifyCode = () => {
  const code = String(Math.floor(1000 + Math.random() * 9000))
  form.value.code = code
  ElMessage.success(`验证码：${code}`)
}

const submitForm = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  loginLoading.value = true
  try {
    const res = await userApi.login(form.value)
    ElMessage.success('登录成功')
    userStore.login(res.data)

    // 登录成功后第一时间获取圈子，确保后续接口能携带 x-circle-id
    try {
      await circleStore.getCircleList(res.data.id)
      router.push('/')
    } catch (err) {
      // 获取圈子失败，根据用户类型跳转
      if (err.code === 401) {
        router.push('/login')
      } else if (res.data.isSuperAdmin) {
        router.push('/circle')
      } else {
        router.push('/noCircle')
      }
    }
  } catch (err) {
    ElMessage.error(err.message || '登录失败')
  } finally {
    loginLoading.value = false
  }
}
</script>

<template>
  <div class="loginBody fs-container">
    <div class="deco d1"></div>
    <div class="deco d2"></div>
    <div class="loginBox">
      <div class="loginFormTitle">
        <div class="mark">友</div>
        <h1>好久不见</h1>
        <p>老友记 · 和朋友一起记录生活</p>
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
            <el-input v-model="form.password" type="password" placeholder="请输入密码" show-password />
          </el-form-item>
          <el-form-item label="验证码" prop="code">
            <div class="codeRow">
              <el-input v-model="form.code" placeholder="请输入验证码" />
              <el-button class="codeBtn" @click="getVerifyCode">获取验证码</el-button>
            </div>
          </el-form-item>
          <el-button
            type="primary"
            class="submitBtn"
            :loading="loginLoading"
            @click="submitForm"
          >
            登 录
          </el-button>
        </el-form>
        <div class="footLinks">
          <span>还没有账号？<router-link class="link" to="/register">立即注册</router-link></span>
          <span class="link muted">忘记密码</span>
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
  background: #f6c67b;
  top: -120px;
  right: -80px;
  animation: drift 12s ease-in-out infinite alternate;
}

.d2 {
  width: 320px;
  height: 320px;
  background: #f0a583;
  bottom: -100px;
  left: -60px;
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
  background: linear-gradient(135deg, var(--accent), var(--gold));
  color: #fff;
  font-family: var(--display);
  font-weight: 900;
  font-size: 28px;
  display: grid;
  place-items: center;
  box-shadow: 0 10px 22px rgba(217, 108, 63, 0.35);
}

.loginFormTitle h1 {
  font-size: 28px;
  font-weight: 900;
  letter-spacing: 3px;
  color: var(--ink);
}

.loginFormTitle p {
  margin-top: 8px;
  font-size: 13px;
  letter-spacing: 1px;
  color: var(--ink-3);
}

.codeRow {
  display: flex;
  gap: 10px;
  width: 100%;
}

.codeBtn {
  flex-shrink: 0;
  height: 32px;
  color: var(--ink-2);
  border-color: var(--line);
  background-color: transparent;
}

.codeBtn:hover {
  color: var(--accent);
  border-color: var(--accent);
  background-color: transparent;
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
  display: flex;
  justify-content: space-between;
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

.link.muted {
  color: var(--ink-3);
}

@keyframes drift {
  to {
    transform: translate(-40px, 30px) scale(1.1);
  }
}
</style>
