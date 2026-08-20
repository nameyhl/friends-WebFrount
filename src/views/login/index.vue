<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import stores from '@/stores'

const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()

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
const loginLoading = ref(false)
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

onMounted(() => {
  const canvas = document.getElementById('backgroundCanvas')
  const ctx = canvas.getContext('2d')
  let width, height
  let mouseX = 0,
    mouseY = 0

  // 紫色粒子
  class Particle {
    constructor() {
      this.x = Math.random() * width
      this.y = Math.random() * height
      this.r = Math.random() * 2.5 + 0.8
      this.speedX = (Math.random() - 0.5) * 0.5
      this.speedY = (Math.random() - 0.5) * 0.5
      this.opacity = Math.random() * 0.4 + 0.2
    }
    update() {
      this.x += this.speedX
      this.y += this.speedY
      if (this.x < 0 || this.x > width) this.speedX *= -1
      if (this.y < 0 || this.y > height) this.speedY *= -1

      // 鼠标引力
      const dx = mouseX - this.x
      const dy = mouseY - this.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < 140) {
        this.x -= dx * 0.008
        this.y -= dy * 0.008
      }
    }
    draw() {
      ctx.beginPath()
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(124, 58, 237, ${this.opacity})`
      ctx.fill()
    }
  }

  let particles = []
  const particleCount = 150

  function resize() {
    width = canvas.width = window.innerWidth
    height = canvas.height = window.innerHeight
    initParticles()
  }

  function initParticles() {
    particles = []
    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle())
    }
  }

  // 淡紫渐变点缀
  function drawBg() {
    const gradient = ctx.createRadialGradient(
      width / 2,
      height / 2,
      0,
      width / 2,
      height / 2,
      Math.max(width, height) / 1.5,
    )
    gradient.addColorStop(0, 'rgba(245, 243, 255, 0.5)')
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
  }

  // 紫色连线
  function drawLine() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x
        const dy = particles[i].y - particles[j].y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < 90) {
          ctx.beginPath()
          ctx.moveTo(particles[i].x, particles[i].y)
          ctx.lineTo(particles[j].x, particles[j].y)
          ctx.strokeStyle = `rgba(124, 58, 237, ${0.25 - dist / 400})`
          ctx.lineWidth = 0.4
          ctx.stroke()
        }
      }
    }
  }

  function animate() {
    ctx.clearRect(0, 0, width, height)
    drawBg()
    particles.forEach((p) => {
      p.update()
      p.draw()
    })
    drawLine()
    requestAnimationFrame(animate)
  }

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX
    mouseY = e.clientY
  })

  window.addEventListener('resize', resize)
  resize()
  animate()
})

onUnmounted(() => {
  window.removeEventListener('mousemove', (e) => {
    console.log('销毁监听')
  })
  window.removeEventListener('resize', (e) => {
    console.log('销毁监听')
  })
})
</script>
<template>
  <div class="loginBody fs-container">
    <div class="backgroundBox">
      <canvas id="backgroundCanvas" class="backgroundCanvas"></canvas>
    </div>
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
            <el-button type="primary" :loading="loginLoading" @click="submitForm" style="width: 50%"
              >登录</el-button
            >
          </div>
        </el-form>
      </div>
    </div>
  </div>
</template>
<style scoped lang="scss">
.backgroundBox {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
.backgroundCanvas {
  width: 100%;
  height: 100%;
}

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
