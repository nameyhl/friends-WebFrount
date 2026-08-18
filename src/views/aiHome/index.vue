<script setup>
import { marked } from 'marked'
import hljs from 'highlight.js'
import AiApi from '@/api/aiApi'
import { ref, onMounted, nextTick } from 'vue'
import dayjs from 'dayjs'

// 配置 marked 支持代码高亮
marked.setOptions({
  highlight: function (code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(code, { language: lang }).value
      } catch (e) {
        console.error('代码高亮错误:', e)
      }
    }
    try {
      return hljs.highlightAuto(code).value
    } catch (e) {
      console.error('代码高亮错误:', e)
    }
    return code
  },
  breaks: true,
  gfm: true,
})

const STORAGE_KEY = 'ai-chat-history'

const answerBox = ref(null)
const sendValue = ref('')
const history = ref([])
const sendLoading = ref(false)
const isUserScrolled = ref(false)
const activeMessageId = ref(null)
const messageRefs = ref({})

let messageIdCounter = 0

// 生成唯一ID
const generateId = () => {
  messageIdCounter++
  return `msg-${Date.now()}-${messageIdCounter}`
}

// 渲染 Markdown
const renderMarkdown = (text) => {
  return marked.parse(text) || ''
}

// 保存历史到 localStorage
const saveHistory = () => {
  try {
    const saveData = history.value.map((item) => ({
      ...item,
      renderedAnswer: '',
    }))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData))
  } catch (e) {
    console.error('保存历史失败:', e)
  }
}

// 加载历史
const loadHistory = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const data = JSON.parse(saved)
      history.value = data.map((item) => ({
        ...item,
        renderedAnswer: item.answerData ? renderMarkdown(item.answerData) : '',
      }))
      // 恢复 ID 计数器
      const maxNum = history.value.reduce((max, item) => {
        const num = parseInt(item.id.split('-')[2] || '0')
        return num > max ? num : max
      }, 0)
      messageIdCounter = maxNum
    }
  } catch (e) {
    console.error('加载历史失败:', e)
  }
}

// 监听滚动事件，判断用户是否手动滚动
const handleScroll = () => {
  if (!answerBox.value) return
  const { scrollTop, scrollHeight, clientHeight } = answerBox.value
  const atBottom = scrollHeight - scrollTop - clientHeight < 50
  isUserScrolled.value = !atBottom
}

// 滚动到底部
const scrollToBottom = () => {
  if (!answerBox.value) return
  nextTick(() => {
    answerBox.value.scrollTop = answerBox.value.scrollHeight
  })
}

// 滚动到指定消息
const scrollToMessage = (id) => {
  if (!answerBox.value) return
  activeMessageId.value = id
  const el = messageRefs.value[id]
  if (el) {
    answerBox.value.scrollTo({
      top: el.offsetTop - 10,
      behavior: 'smooth',
    })
  }
  setTimeout(() => {
    activeMessageId.value = null
  }, 2000)
}

// 清空历史
const clearHistory = () => {
  history.value = []
  localStorage.removeItem(STORAGE_KEY)
  messageIdCounter = 0
}

// 将历史消息格式化为 AI 所需的格式
const formatHistoryForAI = () => {
  const formatted = []
  for (const item of history.value) {
    if (item.answerData) {
      formatted.push({ role: 'user', content: item.sendData })
      formatted.push({ role: 'assistant', content: item.answerData })
    }
  }
  return formatted
}

// 调用ai接口
const callAi = async () => {
  if (!sendValue.value.trim()) return
  sendLoading.value = true

  const input = sendValue.value.trim()
  sendValue.value = ''

  const newMessage = {
    id: generateId(),
    sendData: input,
    answerData: '',
    renderedAnswer: '',
    timestamp: Date.now(),
  }
  history.value.push(newMessage)

  // 格式化历史消息传递给后端
  const formattedHistory = formatHistoryForAI()

  // 如果用户没有手动滚动，自动滚到底部
  if (!isUserScrolled.value) {
    scrollToBottom()
  }

  await AiApi.callAiStream(
    { userMessage: input, history: formattedHistory },
    (chunk) => {
      const msg = history.value[history.value.length - 1]

      msg.answerData += chunk
      msg.renderedAnswer = renderMarkdown(msg.answerData)
      // 用户未滚动时自动滚到底部
      if (!isUserScrolled.value) {
        scrollToBottom()
      }
    },
    () => {
      sendLoading.value = false
      saveHistory()
      if (!isUserScrolled.value) {
        scrollToBottom()
      }
    },
    (error) => {
      sendLoading.value = false
      saveHistory()
      console.error('错误:', error)
    },
  )
}

// 设置消息 ref
const setMessageRef = (id) => (el) => {
  if (el) {
    messageRefs.value[id] = el
  } else {
    delete messageRefs.value[id]
  }
}

onMounted(() => {
  loadHistory()
  nextTick(() => {
    scrollToBottom()
  })
})
</script>
<template>
  <div class="ai-content fs-content">
    <div class="chat-main">
      <div class="anwerBox" ref="answerBox" @scroll="handleScroll">
        <div
          v-for="item in history"
          :key="item.id"
          :ref="setMessageRef(item.id)"
          class="chat-message"
          :class="{ active: activeMessageId === item.id }"
        >
          <div class="message-timestamp">
            {{ dayjs(item.timestamp).format('YYYY-MM-DD HH:mm:ss') }}
          </div>
          <div class="message-send"><strong>您:</strong> {{ item.sendData }}</div>
          <div class="message-answer" v-html="item.renderedAnswer || item.answerData"></div>
        </div>
        <div v-if="history.length === 0" class="empty-tip">暂无对话，开始提问吧~</div>
      </div>
      <div class="aiSendBox">
        <el-input
          v-model="sendValue"
          class="aiSendInput"
          type="textarea"
          :rows="4"
          placeholder="请输入问题 (Ctrl+Enter 发送)"
          :disabled="sendLoading"
          @keyup.enter="callAi()"
        />
        <el-button class="aiSendBtn" type="primary" @click="callAi()" :loading="sendLoading">
          发送
        </el-button>
      </div>
    </div>
    <div class="chat-sidebar">
      <div class="sidebar-header">
        <span>对话目录</span>
        <el-button link type="danger" size="small" @click="clearHistory">清空</el-button>
      </div>
      <div class="sidebar-list">
        <div
          v-for="item in history"
          :key="item.id"
          class="sidebar-item"
          :class="{ active: activeMessageId === item.id }"
          @click="scrollToMessage(item.id)"
        >
          <div class="sidebar-time">{{ dayjs(item.timestamp).format('HH:mm') }}</div>
          <div class="sidebar-preview">{{ item.sendData }}</div>
        </div>
        <div v-if="history.length === 0" class="sidebar-empty">暂无记录</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ai-content {
  display: flex;
  height: 100%;
  padding: 10px;
  box-sizing: border-box;
  gap: 10px;
}

.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.anwerBox {
  flex: 1;
  overflow: auto;
  min-height: 0;
  padding-right: 5px;
}

.chat-sidebar {
  width: 180px;
  flex-shrink: 0;
  background: #f8f9fa;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-bottom: 1px solid #e8e8e8;
  font-weight: 600;
  font-size: 14px;
}

.sidebar-list {
  flex: 1;
  overflow-y: auto;
  padding: 5px 0;
}

.sidebar-item {
  padding: 8px 12px;
  cursor: pointer;
  border-bottom: 1px solid #eee;
  transition: background 0.2s;

  &:hover {
    background: #e8f0fe;
  }

  &.active {
    background: var(--el-color-primary-light-9);
    border-left: 3px solid var(--el-color-primary);
  }
}

.sidebar-time {
  font-size: 12px;
  color: #999;
}

.sidebar-preview {
  font-size: 13px;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
}

.sidebar-empty {
  padding: 20px;
  text-align: center;
  color: #999;
  font-size: 13px;
}

.aiSendBox {
  flex-shrink: 0;
  position: relative;
  padding-top: 10px;
}
.aiSendInput {
  width: calc(100% - 100px);
}
:deep(.aiSendInput .el-textarea__inner) {
  resize: none;
}
.aiSendBtn {
  position: absolute;
  bottom: 10px;
  right: 0;
}

.chat-message {
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
  scroll-margin-top: 20px;

  &.active {
    background: #fff9e6;
    border-radius: 6px;
    transition: background 0.3s;
  }
}

.message-timestamp {
  font-size: 12px;
  color: #999;
  margin-bottom: 6px;
}

.empty-tip {
  text-align: center;
  color: #999;
  padding: 40px 0;
}

.message-send {
  margin-bottom: 8px;
  color: #666;
}

.message-answer {
  line-height: 1.8;
  word-break: break-word;

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4) {
    margin: 16px 0 8px;
    font-weight: 600;
  }

  :deep(p) {
    margin: 8px 0;
  }

  :deep(ul),
  :deep(ol) {
    padding-left: 24px;
    margin: 8px 0;
  }

  :deep(li) {
    margin: 4px 0;
  }

  :deep(blockquote) {
    border-left: 4px solid var(--el-color-primary);
    padding-left: 12px;
    color: #666;
    margin: 8px 0;
  }

  :deep(code) {
    background: #f5f5f5;
    padding: 2px 6px;
    border-radius: 4px;
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 13px;
  }

  :deep(pre) {
    background: #1e1e1e;
    color: #d4d4d4;
    padding: 12px;
    border-radius: 6px;
    overflow-x: auto;
    margin: 8px 0;

    code {
      background: transparent;
      color: inherit;
      padding: 0;
    }
  }

  :deep(table) {
    border-collapse: collapse;
    margin: 8px 0;
    width: 100%;

    th,
    td {
      border: 1px solid #ddd;
      padding: 8px;
      text-align: left;
    }

    th {
      background: #f5f5f5;
    }
  }

  :deep(hr) {
    border: none;
    border-top: 1px solid #e0e0e0;
    margin: 16px 0;
  }

  :deep(a) {
    color: var(--el-color-primary);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  :deep(img) {
    max-width: 100%;
    border-radius: 4px;
  }
}
</style>
