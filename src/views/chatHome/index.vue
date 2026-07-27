<script setup>
import { onBeforeUnmount, onMounted, nextTick } from 'vue'
import { dayjs, ElMessage } from 'element-plus'
import WebSocketUtil from '@/utils/ws.util.js'
import DBUtil from '@/utils/db.util.js'

import stores from '@/stores'
const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()

const circleId = circleStore.checkedCircle.circleId
const token = userStore.user.token
const selfId = userStore.user.id

const dbUtil = new DBUtil('chatHome', circleId, 'id')

const messageList = ref([])

const wsUtil = new WebSocketUtil(circleId, token)

const initWs = () => {
  wsUtil.onConnected = (data) => {
    console.log('连接成功:', data)
  }

  wsUtil.onMessage = (message) => {
    messageList.value.push(message)
    console.log('收到消息:', message)
    // 存储消息到数据库
    dbUtil.add(message)
    // 渲染消息到界面
    // { id, username, nickname, content, timestamp, circleId }
  }

  wsUtil.onSystem = (system) => {
    console.log('系统消息:', system)
    ElMessage({
      message: system.content,
      type: 'info',
    })
  }

  wsUtil.onUserList = (userList) => {
    console.log('在线用户:', userList)
  }

  wsUtil.onError = (error) => {
    console.error('错误:', error)
  }

  // 连接
  wsUtil.connect().then(() => {
    // 发送消息

    // 发送正在输入状态
    wsUtil.sendTyping(true)
  })
}

const initDB = async () => {
  await dbUtil.open()
}

// sendMessage
const sendMessage = (message) => {
  wsUtil.sendMessage(message)
}

import { ref } from 'vue'
const inputValue = ref('')
const messageContent = ref(null)

onMounted(async () => {
  await initDB()
  initWs()
  // 从数据库中获取所有消息
  const messages = await dbUtil.getAll()
  messageList.value = messages
  // 渲染消息到界面
  nextTick(() => {
    console.log(messageContent.value)
    messageContent.value.scrollTop = messageContent.value.scrollHeight
  })
})
onBeforeUnmount(() => {
  wsUtil.disconnect()
})
</script>

<template>
  <div class="fs-content fs-chatHome">
    <el-splitter layout="vertical">
      <el-splitter-panel ref="messageContent">
        <div
          v-for="item in messageList"
          :key="item.id"
          class="messageBox"
          :class="selfId == item.userId ? 'selfBox' : ''"
        >
          <div class="messageTop">
            <p class="userName">{{ item.username }}</p>
            <p class="timeBox">{{ dayjs(item.timestamp).format('YYYY-MM-DD hh:mm:ss') }}</p>
          </div>
          <p class="messageContent">{{ item.content }}</p>
        </div>
      </el-splitter-panel>
      <el-splitter-panel class="chatInput">
        <el-input
          class="chatInput-input"
          type="textarea"
          v-model="inputValue"
          placeholder="请输入"
          clearable
        />
        <div class="input-bottom">
          <el-button type="primary" @click="sendMessage(inputValue)">发送</el-button>
        </div>
      </el-splitter-panel>
    </el-splitter>
  </div>
</template>

<style scoped lang="scss">
.fs-chatHome {
  padding: 10px;
}
.chatInput {
  height: 100%;

  border-top: none;
  overflow: hidden;
}
.chatInput-input {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  border: 1px solid var(--el-color-primary);
}
:deep(.el-textarea__inner) {
  height: 100%;
  max-height: 100% !important;
  border-top: none;
  resize: none;
  box-shadow: none;
}
.input-bottom {
  position: absolute;
  bottom: 0;
  right: 0;
  left: 0;
  padding: 10px;
  display: flex;
  justify-content: flex-end;
}
.selfBox {
  text-align: right;
  .messageTop {
    justify-content: flex-end;
  }
}
.userName {
  padding-right: 10px;
}
.messageTop {
  display: flex;
  font-size: 14px;
  width: 100%;
}
.messageContent {
  padding: 0 0 10px 10px;
}
</style>
