<script setup>
import { computed, onBeforeUnmount, onMounted, nextTick, ref, watch } from 'vue'
import { dayjs, ElMessage } from 'element-plus'
import { ArrowDown, User } from '@element-plus/icons-vue'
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
const memberOpen = ref(false) // 移动端在线成员抽屉

// 状态控制
const isAtBottom = ref(true) // 是否在底部
const showBackToBottom = ref(false) // 是否显示回到底部按钮
const initLoading = ref(true) // 初始化加载中
const wsKicked = ref(false) // 账号是否已被其他页面顶替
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

  // 同一账号在其他页面登录，当前连接已被服务端断开
  wsUtil.onKicked = (data) => {
    wsKicked.value = true
    ElMessage({
      message: data?.content || '账号已在其他地方登录',
      type: 'error',
      duration: 0,
      showClose: true,
    })
  }

  wsUtil
    .connect()
    .then(() => {
      wsUtil.sendTyping(true)
    })
    .catch((error) => {
      // 移动端最常见的失败原因：访问的不是同一主机/端口，或后端未启动
      console.error('实时消息连接失败:', error)
      ElMessage.warning('实时消息连接失败，请检查网络后刷新页面')
    })
}

// ============ 数据库初始化 ============
const initDB = async () => {
  await dbUtil.open()
}

// ============ 发送消息 ============
const sendMessage = (message) => {
  if (wsKicked.value) {
    ElMessage.warning('账号已在其他地方登录，当前页面已断开')
    return
  }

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

// ============ 展示辅助 ============
const avatarPalette = [
  'linear-gradient(135deg, #7a9e7e, #a8c2a8)',
  'linear-gradient(135deg, #8fa6c9, #b9cde8)',
  'linear-gradient(135deg, #d96c3f, #e0a83e)',
  'linear-gradient(135deg, #b98d7a, #d9b28c)',
]

const avatarStyle = (name = '') => {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash += name.charCodeAt(i)
  }
  return { background: avatarPalette[hash % avatarPalette.length] }
}

const avatarText = (name = '') => name.slice(0, 1) || '友'

const showTime = (timestamp) => {
  const time = dayjs(timestamp)
  return time.isSame(dayjs(), 'day')
    ? time.format('HH:mm')
    : time.format('MM-DD HH:mm')
}

const onlineCount = computed(() => onlineUsers.value.length)
</script>

<template>
  <div class="chatView">
    <div class="chatSide">
      <div class="sideTitle">
        在线成员
        <span class="tag">{{ onlineCount }}</span>
      </div>
      <div v-if="onlineUsers.length === 0" class="sideEmpty">暂时只有你在这里</div>
      <div v-for="(user, index) in onlineUsers" :key="index" class="member">
        <div class="memberAvatar" :style="avatarStyle(user.username)">
          {{ avatarText(user.username) }}
          <span class="onlineDot"></span>
        </div>
        <div class="memberMeta">
          <b>{{ user.username }}</b>
          <span>在线</span>
        </div>
      </div>
    </div>

    <div class="chatMain">
      <div class="chatMobileBar">
        <div class="chatMobileTitle">聊天室</div>
        <button class="chatMobileMembers" type="button" @click="memberOpen = true">
          <el-icon><User /></el-icon>
          在线 {{ onlineCount }}
        </button>
      </div>
      <div class="messageListWrapper" v-loading="initLoading">
        <div class="messageListContent" ref="messageContent">
          <div v-if="messageList.length === 0" class="chatEmpty">
            还没有消息，先打个招呼吧
          </div>
          <div
            v-for="item in messageList"
            :key="item.id"
            class="msg"
            :class="{ me: selfId == item.userId }"
          >
            <div class="ava" :style="avatarStyle(item.username)">
              {{ avatarText(item.username) }}
            </div>
            <div class="msgBody">
              <div class="meta">
                {{ item.username }} · {{ showTime(item.timestamp) }}
              </div>
              <div class="bubble">{{ item.content }}</div>
            </div>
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

      <div v-if="wsKicked" class="kickedTip">
        账号已在其他地方登录，当前页面已断开
      </div>

      <div class="chatInputBar">
        <el-input
          class="chatTextarea"
          type="textarea"
          v-model="inputValue"
          :placeholder="wsKicked ? '账号已在其他地方登录' : '说点什么…（Enter 发送）'"
          :autosize="{ minRows: 1, maxRows: 4 }"
          :disabled="wsKicked"
          @keydown.enter.prevent="sendMessage(inputValue)"
        />
        <el-button
          type="primary"
          class="sendBtn"
          :disabled="wsKicked"
          @click="sendMessage(inputValue)"
        >
          发送
        </el-button>
      </div>
    </div>

    <el-drawer v-model="memberOpen" title="在线成员" direction="btt" size="60%">
      <div class="drawerMembers">
        <div v-if="onlineUsers.length === 0" class="sideEmpty">暂时只有你在这里</div>
        <div v-for="(user, index) in onlineUsers" :key="index" class="member">
          <div class="memberAvatar" :style="avatarStyle(user.username)">
            {{ avatarText(user.username) }}
            <span class="onlineDot"></span>
          </div>
          <div class="memberMeta">
            <b>{{ user.username }}</b>
            <span>在线</span>
          </div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped lang="scss">
.chatView {
  display: flex;
  height: 100%;
  overflow: hidden;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.chatSide {
  width: 220px;
  flex-shrink: 0;
  padding: 20px 16px;
  overflow-y: auto;
  border-right: 1px solid var(--line);
  background-color: rgba(250, 246, 239, 0.6);
}

.sideTitle {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 16px;
  font-family: var(--display);
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
}

.tag {
  padding: 1px 8px;
  border-radius: 999px;
  font-family: var(--body);
  font-size: 11px;
  font-weight: 500;
  background-color: var(--sage-soft);
  color: #4e6b52;
}

.sideEmpty {
  font-size: 12px;
  color: var(--ink-3);
}

.member {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;

  &:hover {
    background-color: #fff;
  }
}

.memberAvatar {
  position: relative;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}

.onlineDot {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background-color: #5baa5e;
  border: 2px solid #fff;
}

.memberMeta {
  min-width: 0;

  b {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    display: block;
    font-size: 11px;
    color: var(--ink-3);
  }
}

.chatMain {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

// 移动端顶部成员栏（桌面隐藏）
.chatMobileBar {
  display: none;
}

.drawerMembers {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.messageListWrapper {
  position: relative;
  flex: 1;
  min-height: 0;
  width: 100%;
}

.messageListContent {
  box-sizing: border-box;
  height: 100%;
  overflow-y: auto;
  padding: 24px 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.chatEmpty {
  margin: auto;
  font-size: 13px;
  color: var(--ink-3);
}

.msg {
  display: flex;
  gap: 10px;
  max-width: 70%;
}

.msg.me {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.ava {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 12px;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}

.msgBody {
  min-width: 0;
}

.meta {
  margin-bottom: 4px;
  font-size: 11px;
  color: var(--ink-3);
}

.msg.me .msgBody {
  text-align: right;
}

.bubble {
  display: inline-block;
  max-width: 100%;
  padding: 10px 15px;
  border-radius: 4px 16px 16px 16px;
  background-color: #fff;
  border: 1px solid var(--line);
  box-shadow: 0 2px 6px rgba(43, 38, 34, 0.04);
  font-size: 14px;
  line-height: 1.6;
  color: var(--ink);
  word-wrap: break-word;
  white-space: pre-wrap;
}

.msg.me .bubble {
  background-color: var(--accent);
  border-color: var(--accent);
  color: #fff;
  border-radius: 16px 4px 16px 16px;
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
  padding: 7px 15px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 999px;
  box-shadow: var(--shadow);
  cursor: pointer;
  color: var(--accent);
  font-size: 13px;
  transition: all 0.3s ease;
  user-select: none;
  z-index: 10;

  &:hover {
    background: var(--accent-soft);
  }

  .el-icon {
    font-size: 15px;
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

.kickedTip {
  padding: 8px 22px;
  font-size: 12px;
  color: var(--el-color-danger);
  background-color: rgba(192, 69, 58, 0.08);
  border-top: 1px solid var(--line);
}

.chatInputBar {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  padding: 14px 22px;
  border-top: 1px solid var(--line);
  background-color: rgba(250, 246, 239, 0.6);
}

.chatTextarea {
  flex: 1;
  min-width: 0;
}

:deep(.el-textarea__inner) {
  resize: none;
  border-radius: 12px;
  padding: 9px 14px;
  box-shadow: 0 0 0 1px var(--line) inset;
  background-color: #fff;
}

.sendBtn {
  height: 38px;
  padding: 0 24px;
}

@include mobile {
  .chatView {
    flex-direction: column;
  }

  .chatSide {
    display: none;
  }

  .chatMobileBar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex: none;
    padding: 10px 14px;
    border-bottom: 1px solid var(--line);
    background-color: rgba(250, 246, 239, 0.6);
  }

  .chatMobileTitle {
    font-family: var(--display);
    font-size: 15px;
    font-weight: 700;
    color: var(--ink);
  }

  .chatMobileMembers {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background-color: #fff;
    font-family: var(--body);
    font-size: 12px;
    color: var(--ink-2);
    cursor: pointer;

    .el-icon {
      font-size: 14px;
    }
  }

  .messageListContent {
    padding: 16px 12px;
    gap: 12px;
  }

  .msg {
    max-width: 78%;
    gap: 8px;
  }

  .ava {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    font-size: 12px;
  }

  .bubble {
    padding: 9px 12px;
    font-size: 14px;
    overflow-wrap: anywhere;
  }

  .chatInputBar {
    gap: 8px;
    padding: 10px 12px;
  }

  .sendBtn {
    height: 36px;
    padding: 0 16px;
  }
}
</style>
