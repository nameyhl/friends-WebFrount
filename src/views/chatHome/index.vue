<script setup>
import { onBeforeUnmount, onMounted, nextTick, ref, watch } from 'vue'
import { dayjs, ElMessage } from 'element-plus'
import { ArrowDown, UserFilled } from '@element-plus/icons-vue'
import WebSocketUtil from '@/utils/ws.util.js'
import DBUtil from '@/utils/db.util.js'

// ============ store相关 ============
import stores from '@/stores'
const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()
const circleId = circleStore.checkedCircle.circleId
const token = userStore.user.token
const selfId = userStore.user.id

// ============ 数据库相关 ============
const dbUtil = new DBUtil('chatHome', circleId, 'id')

// ============ 变量相关 ============
const messageList = ref([])
const inputValue = ref('')
const messageContent = ref(null)
const onlineUsers = ref([])

// 状态控制
const isAtBottom = ref(true) // 是否在底部
const showBackToBottom = ref(false) // 是否显示回到底部按钮
const initLoading = ref(true) // 初始化加载中
let isUserScrolling = false // 用户是否正在手动滚动
let scrollTimer = null // 滚动计时器
let resizeObserver = null

const wsUtil = new WebSocketUtil(circleId, token)

// ============ 判断是否在底部 ============
const checkIsAtBottom = (el) => {
  if (!el) return true
  const { scrollTop, clientHeight, scrollHeight } = el
  // 允许 5px 误差
  return scrollTop + clientHeight >= scrollHeight - 5
}

// ============ 滚动到底部 ============
const scrollToBottom = (smooth = true) => {
  nextTick(() => {
    const el = messageContent.value
    if (!el) return

    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    })
  })
}

// ============ 处理滚动事件 ============
const handleScroll = () => {
  const el = messageContent.value
  if (!el) return

  const atBottom = checkIsAtBottom(el)
  isAtBottom.value = atBottom
  showBackToBottom.value = !atBottom

  // 如果不在底部，标记用户正在滚动
  if (!atBottom) {
    isUserScrolling = true

    // 清除之前的计时器
    clearTimeout(scrollTimer)

    // 用户停止滚动 3 秒后，重置标记
    scrollTimer = setTimeout(() => {
      isUserScrolling = false
    }, 3000)
  } else {
    // 滚到底部时，取消用户滚动标记
    isUserScrolling = false
    clearTimeout(scrollTimer)
  }
}

// ============ 回到底部 ============
const backToBottom = () => {
  isUserScrolling = false
  showBackToBottom.value = false
  scrollToBottom(true)
}

// ============ WebSocket 相关 ============
const initWs = () => {
  wsUtil.onConnected = (data) => {
    console.log('连接成功', data)
  }

  wsUtil.onMessage = (message) => {
    messageList.value.push(message)
    dbUtil.add(message)

    // 只有用户在底部时才自动滚动
    if (isAtBottom.value) {
      scrollToBottom(true)
    }
  }

  wsUtil.onSystem = (system) => {
    ElMessage({
      message: system.content,
      type: 'info',
    })
  }

  wsUtil.onUserList = (userList) => {
    console.log('在线用户:', userList)

    onlineUsers.value = userList
  }

  wsUtil.onError = (error) => {
    console.error('错误:', error)
  }

  wsUtil.connect().then(() => {
    wsUtil.sendTyping(true)
  })
}

// ============ 数据库初始化 ============
const initDB = async () => {
  await dbUtil.open()
}

// ============ 发送消息 ============
const sendMessage = (message) => {
  if (!message || message.trim() === '') {
    ElMessage.warning('请输入消息内容')
    return
  }

  wsUtil.sendMessage(message)
  inputValue.value = ''

  // 发送后立即滚动到底部（因为本地会立即显示）
  // 但通过 wsUtil.onMessage 处理，避免重复
}

// ============ 设置 ResizeObserver ============
const setupResizeObserver = () => {
  const el = messageContent.value
  if (!el) return

  resizeObserver = new ResizeObserver(() => {
    // 内容高度变化时，如果用户在底部则自动滚动
    if (isAtBottom.value && !isUserScrolling) {
      scrollToBottom(true)
    }
  })

  resizeObserver.observe(el)
}

// ============ 监听消息列表变化 ============
watch(
  () => messageList.value.length,
  () => {
    // 消息列表变化时，如果用户在底部则自动滚动
    if (isAtBottom.value && !isUserScrolling) {
      nextTick(() => {
        scrollToBottom(true)
      })
    }
  },
)

// ============ 生命周期 ============
onMounted(async () => {
  try {
    await initDB()
    initWs()

    const messages = await dbUtil.getAll()
    messageList.value = messages

    await nextTick()

    const el = messageContent.value
    if (el) {
      // 添加滚动监听
      el.addEventListener('scroll', handleScroll)

      // 设置 ResizeObserver
      setupResizeObserver()
    }

    // 初次滚动到底部
    scrollToBottom(false)

    // 延迟一帧后更新底部状态
    requestAnimationFrame(() => {
      if (el) {
        isAtBottom.value = checkIsAtBottom(el)
        showBackToBottom.value = !isAtBottom.value
      }
    })
  } finally {
    initLoading.value = false
  }
})

onBeforeUnmount(() => {
  wsUtil.disconnect()
  resizeObserver?.disconnect()

  const el = messageContent.value
  if (el) {
    el.removeEventListener('scroll', handleScroll)
  }

  clearTimeout(scrollTimer)
})

// ============ 查看在线用户 ============
const drawerVisible = ref(false)
const openDrawer = () => {
  drawerVisible.value = true
}
</script>

<template>
  <div class="fs-content fs-chatHome">
    <el-splitter layout="vertical">
      <el-splitter-panel>
        <div class="messageListWrapper" v-loading="initLoading">
          <div class="messageListContent" ref="messageContent">
            <div
              v-for="item in messageList"
              :key="item.id"
              class="messageBox"
              :class="selfId == item.userId ? 'selfBox' : ''"
            >
              <div class="messageTop">
                <p class="userName">{{ item.username }}</p>
                <p class="timeBox">{{ dayjs(item.timestamp).format('YYYY-MM-DD HH:mm:ss') }}</p>
              </div>
              <p class="messageContent">{{ item.content }}</p>
            </div>
          </div>

          <!-- 回到底部按钮 -->
          <transition name="fade-slide">
            <div v-if="showBackToBottom" class="back-to-bottom-btn" @click="backToBottom">
              <el-icon><ArrowDown /></el-icon>
              <span>回到底部</span>
            </div>
          </transition>
        </div>
      </el-splitter-panel>

      <el-splitter-panel class="chatInput">
        <el-input
          class="chatInput-input"
          type="textarea"
          v-model="inputValue"
          placeholder="请输入"
          clearable
          @keydown.enter.prevent="sendMessage(inputValue)"
        />
        <div class="bottom-tools-box">
          <div class="input-tool">
            <el-tooltip class="item" effect="dark" content="查看在线用户" placement="top">
              <el-icon @click="openDrawer"><UserFilled /></el-icon>
            </el-tooltip>
          </div>
          <div class="input-bottom">
            <el-button type="primary" @click="sendMessage(inputValue)">发送</el-button>
          </div>
        </div>
      </el-splitter-panel>
    </el-splitter>
    <el-drawer v-model="drawerVisible" :with-header="false" direction="btt" resizable>
      <div class="userList">
        <div v-for="(user, index) in onlineUsers" :key="index" class="userItem">
          {{ user.username }}
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped lang="scss">
.fs-chatHome {
  padding: 10px;
  height: 100%;
  box-sizing: border-box;
}

.messageListWrapper {
  position: relative;
  height: 100%;
  width: 100%;
}

.messageListContent {
  height: 100%;
  overflow-y: auto;
  padding-right: 5px;

  // 美化滚动条
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;

    &:hover {
      background: #a8a8a8;
    }
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }
}

// 回到底部按钮样式
.back-to-bottom-btn {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: #ffffff;
  border: 1px solid #dcdfe6;
  border-radius: 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  cursor: pointer;
  color: #409eff;
  font-size: 14px;
  transition: all 0.3s ease;
  user-select: none;
  z-index: 10;

  &:hover {
    background: #f5f7fa;
    box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.15);
    transform: translateX(-50%) scale(1.05);
  }

  &:active {
    transform: translateX(-50%) scale(0.95);
  }

  .el-icon {
    font-size: 16px;
  }
}

// 按钮动画
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}

.chatInput {
  height: 100%;
  border-top: none;
  overflow: hidden;
  position: relative;
}

.chatInput-input {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  align-items: center;
  border: 1px solid var(--el-color-primary-light-8);
}

:deep(.el-textarea__inner) {
  height: 100% !important;
  max-height: 100% !important;
  border-top: none;
  resize: none;
  box-shadow: none;
}

.bottom-tools-box {
  box-sizing: border-box;
  width: 100%;
  position: absolute;
  bottom: 10px;
  display: flex;
  padding: 10px;
  justify-content: space-between;
}
.input-tool {
  display: flex;
  font-size: 25px;
  align-items: center;
  cursor: pointer;
  &:hover {
    color: var(--el-color-primary);
  }
}
.input-bottom {
}

.messageBox {
  margin-bottom: 15px;

  .messageTop {
    display: flex;
    font-size: 14px;
    align-items: center;

    .userName {
      font-weight: bold;
      margin-right: 10px;
    }

    .timeBox {
      font-size: 12px;
      color: #999;
    }
  }

  .messageContent {
    padding: 8px 12px;
    margin: 5px 0;
    background: #f5f5f5;
    border-radius: 8px;
    display: inline-block;
    max-width: 70%;
    word-wrap: break-word;
  }
}

.selfBox {
  text-align: right;

  .messageTop {
    justify-content: flex-end;
  }

  .messageContent {
    background: #95ec69;
    text-align: left;
  }
}
</style>
