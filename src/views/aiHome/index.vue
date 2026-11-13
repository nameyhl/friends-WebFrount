<script setup>
import { marked } from 'marked'
import hljs from 'highlight.js'
import AiApi from '@/api/aiApi'
import { ref, onMounted, nextTick } from 'vue'
import dayjs from 'dayjs'
import ActionCard from './components/ActionCard.vue'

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
      history.value = data.map((item) => {
        const actions = (item.actions || []).map((action) => {
          const expired =
            action.status === 'pending' &&
            action.expireAt &&
            new Date(action.expireAt).getTime() < Date.now()
          return expired ? { ...action, status: 'expired' } : action
        })
        // 修复历史遗留的空回答，避免刷新后永久显示"正在思考…"
        const answerData =
          !item.answerData && !actions.length
            ? '助手没有返回内容，请重试。'
            : item.answerData
        return {
          ...item,
          actions,
          answerData,
          renderedAnswer: answerData ? renderMarkdown(answerData) : '',
        }
      })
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

// 快捷提问
const quickAsk = (question) => {
  if (sendLoading.value) return
  sendValue.value = question
  callAi()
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
    actions: [],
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
      const msg = history.value[history.value.length - 1]
      // 兜底：流正常结束但没有任何内容或操作，避免气泡一直停在"正在思考…"
      if (msg && !msg.answerData && !msg.actions?.length) {
        msg.answerData = '助手没有返回内容，请重试。'
        msg.renderedAnswer = renderMarkdown(msg.answerData)
      }
      sendLoading.value = false
      saveHistory()
      if (!isUserScrolled.value) {
        scrollToBottom()
      }
    },
    (error) => {
      const msg = history.value[history.value.length - 1]
      const text = `助手暂时不可用：${error || '请稍后重试'}`
      if (msg) {
        msg.answerData = msg.answerData ? `${msg.answerData}\n\n> ${text}` : text
        msg.renderedAnswer = renderMarkdown(msg.answerData)
      }
      sendLoading.value = false
      saveHistory()
      if (!isUserScrolled.value) {
        scrollToBottom()
      }
      console.error('错误:', error)
    },
    (action) => {
      const msg = history.value[history.value.length - 1]
      msg.actions.push({ ...action, status: 'pending' })
      if (!isUserScrolled.value) {
        scrollToBottom()
      }
    },
  )
}

// 操作卡片状态变更后同步持久化
const onActionResolved = (item, { actionId, status }) => {
  const target = item.actions.find((action) => action.actionId === actionId)
  if (target) {
    target.status = status
    saveHistory()
  }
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
  <div class="aiView">
    <div class="headRow">
      <div>
        <div class="pageTitle">智能助手</div>
        <div class="pageSub">问它点什么，比如「这周末去哪玩」</div>
      </div>
      <div class="spacer"></div>
      <el-button text @click="clearHistory">清空对话</el-button>
    </div>

    <div class="aiLayout">
      <div class="hist">
        <div class="histTitle">对话目录</div>
        <div class="histList">
          <div
            v-for="item in history"
            :key="item.id"
            class="histItem"
            :class="{ active: activeMessageId === item.id }"
            @click="scrollToMessage(item.id)"
          >
            <div class="histTime">{{ dayjs(item.timestamp).format('HH:mm') }}</div>
            <div class="histText">{{ item.sendData }}</div>
          </div>
          <div v-if="history.length === 0" class="histEmpty">暂无记录</div>
        </div>
        <el-button class="newChatBtn" @click="clearHistory">＋ 新对话</el-button>
      </div>

      <div class="chatCard">
        <div class="anwerBox" ref="answerBox" @scroll="handleScroll">
          <div v-if="history.length === 0" class="emptyGuide">
            <div class="emptyTitle">今天想聊点什么？</div>
            <p class="emptySub">我可以帮你规划行程、推荐美食、发起活动</p>
            <div class="quickChips">
              <button
                v-for="question in [
                  '规划一次周末一日游',
                  '推荐几家附近的美食',
                  '帮我发起一个聚会活动',
                ]"
                :key="question"
                class="qChip"
                @click="quickAsk(question)"
              >
                {{ question }}
              </button>
            </div>
          </div>

          <div
            v-for="item in history"
            :key="item.id"
            :ref="setMessageRef(item.id)"
            class="chatMessage"
            :class="{ active: activeMessageId === item.id }"
          >
            <div class="msgRow me">
              <div class="msgBody">
                <div class="meta">{{ dayjs(item.timestamp).format('HH:mm') }}</div>
                <div class="userBubble">{{ item.sendData }}</div>
              </div>
              <div class="userAva">我</div>
            </div>
            <div class="msgRow ai">
              <div class="aiAva">友</div>
              <div class="msgBody">
                <div class="meta">智能助手</div>
                <div
                  class="aiBubble"
                  v-html="
                    item.renderedAnswer ||
                    item.answerData ||
                    (item.actions?.length ? '已为你准备好操作，请在下方确认。' : '正在思考…')
                  "
                ></div>
                <ActionCard
                  v-for="action in item.actions"
                  :key="action.actionId"
                  :action="action"
                  @resolved="onActionResolved(item, $event)"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="aiSendBar">
          <el-input
            v-model="sendValue"
            class="aiSendInput"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 4 }"
            placeholder="请输入问题（Enter 发送）"
            :disabled="sendLoading"
            @keyup.enter="callAi()"
          />
          <el-button class="aiSendBtn" type="primary" @click="callAi()" :loading="sendLoading">
            发送
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.aiView {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.headRow {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 18px;
  flex-shrink: 0;
}

.pageTitle {
  font-family: var(--display);
  font-size: 24px;
  font-weight: 900;
  letter-spacing: 1px;
  color: var(--ink);
}

.pageSub {
  margin-top: 4px;
  font-size: 13px;
  color: var(--ink-3);
}

.spacer {
  flex: 1;
}

.aiLayout {
  display: flex;
  gap: 20px;
  flex: 1;
  min-height: 0;
}

.hist {
  width: 240px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: hidden;
}

.histTitle {
  padding: 0 4px 6px;
  font-family: var(--display);
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
}

.histList {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.histItem {
  padding: 10px 14px;
  border-radius: 12px;
  cursor: pointer;
  transition: 0.18s;
  color: var(--ink-2);

  &:hover {
    background-color: #fff;
  }

  &.active {
    background-color: var(--ink);
    color: #fff6ec;
  }
}

.histTime {
  font-size: 11px;
  color: var(--ink-3);
}

.histItem.active .histTime {
  color: rgba(255, 246, 236, 0.7);
}

.histText {
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.histEmpty {
  padding: 16px 4px;
  font-size: 13px;
  color: var(--ink-3);
}

.newChatBtn {
  flex-shrink: 0;
  width: 100%;
  margin-top: 6px;
}

.chatCard {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.anwerBox {
  flex: 1;
  overflow: auto;
  min-height: 0;
  padding: 26px 30px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.emptyGuide {
  margin: auto;
  max-width: 460px;
  text-align: center;
}

.emptyTitle {
  font-family: var(--display);
  font-size: 20px;
  font-weight: 700;
  color: var(--ink);
}

.emptySub {
  margin: 8px 0 18px;
  font-size: 13px;
  color: var(--ink-3);
}

.quickChips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
}

.qChip {
  padding: 9px 16px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background-color: #fff;
  font-family: var(--body);
  font-size: 13px;
  color: var(--ink-2);
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
    transform: translateY(-1px);
  }
}

.chatMessage {
  padding: 4px 0;
  scroll-margin-top: 20px;
  border-radius: 12px;
  transition: background 0.3s;

  &.active {
    background-color: #fdf6e6;
  }
}

.msgRow {
  display: flex;
  gap: 12px;
  max-width: 80%;
}

.msgRow + .msgRow {
  margin-top: 14px;
}

.msgRow.me {
  margin-left: auto;
  flex-direction: row-reverse;
}

.userAva,
.aiAva {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 12px;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}

.userAva {
  background: linear-gradient(135deg, var(--accent), var(--gold));
}

.aiAva {
  background: linear-gradient(135deg, var(--sage), var(--gold));
}

.msgBody {
  min-width: 0;
}

.meta {
  margin-bottom: 4px;
  font-size: 11px;
  color: var(--ink-3);
}

.msgRow.me .meta {
  text-align: right;
}

.userBubble {
  display: inline-block;
  padding: 10px 15px;
  border-radius: 16px 4px 16px 16px;
  background-color: var(--accent);
  color: #fff;
  font-size: 14px;
  line-height: 1.6;
  word-wrap: break-word;
  white-space: pre-wrap;
}

.aiBubble {
  padding: 12px 16px;
  border: 1px solid var(--line);
  border-radius: 4px 16px 16px 16px;
  background-color: #fff;
  box-shadow: 0 2px 6px rgba(43, 38, 34, 0.04);
  font-size: 14px;
  line-height: 1.8;
  color: var(--ink);
  word-break: break-word;

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4) {
    margin: 12px 0 6px;
    font-family: var(--display);
    font-weight: 700;
  }

  :deep(p) {
    margin: 6px 0;
  }

  :deep(ul),
  :deep(ol) {
    padding-left: 22px;
    margin: 6px 0;
  }

  :deep(li) {
    margin: 3px 0;
  }

  :deep(blockquote) {
    border-left: 3px solid var(--accent);
    padding-left: 12px;
    color: var(--ink-2);
    margin: 8px 0;
  }

  :deep(code) {
    background-color: var(--accent-soft);
    color: var(--accent-deep);
    padding: 2px 6px;
    border-radius: 4px;
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 13px;
  }

  :deep(pre) {
    background: #2b2622;
    color: #f4efe7;
    padding: 12px 14px;
    border-radius: 10px;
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
      border: 1px solid var(--line);
      padding: 8px;
      text-align: left;
    }

    th {
      background-color: var(--paper);
    }
  }

  :deep(hr) {
    border: none;
    border-top: 1px solid var(--line);
    margin: 14px 0;
  }

  :deep(a) {
    color: var(--accent);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  :deep(img) {
    max-width: 100%;
    border-radius: 8px;
  }
}

.aiSendBar {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  padding: 14px 22px;
  border-top: 1px solid var(--line);
  background-color: rgba(250, 246, 239, 0.6);
}

.aiSendInput {
  flex: 1;
  min-width: 0;
}

:deep(.aiSendInput .el-textarea__inner) {
  resize: none;
  border-radius: 12px;
  padding: 9px 14px;
  background-color: #fff;
}

.aiSendBtn {
  height: 38px;
  padding: 0 24px;
}

@include mobile {
  .headRow {
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }

  .pageTitle {
    font-size: 20px;
  }

  .pageSub {
    font-size: 12px;
  }

  .aiLayout {
    flex-direction: column;
    gap: 10px;
  }

  .hist {
    flex-direction: row;
    align-items: center;
    gap: 8px;
    width: 100%;
    max-height: 58px;
    overflow-x: auto;
    overflow-y: hidden;
  }

  .histTitle,
  .histEmpty {
    display: none;
  }

  .histList {
    flex: none;
    flex-direction: row;
    gap: 6px;
    max-width: 100%;
    overflow-x: auto;
    overflow-y: hidden;

    @include touch {
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
  }

  .histItem {
    flex: none;
    max-width: 150px;
    padding: 8px 12px;
    background-color: #fff;
    border: 1px solid var(--line);
  }

  .newChatBtn {
    flex: none;
    width: auto;
    margin-top: 0;
    white-space: nowrap;
  }

  .anwerBox {
    padding: 16px 12px;
    gap: 16px;
  }

  .emptyGuide {
    max-width: 100%;
  }

  .emptyTitle {
    font-size: 18px;
  }

  .msgRow {
    max-width: 92%;
    gap: 8px;
  }

  .userAva,
  .aiAva {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    font-size: 12px;
  }

  .userBubble,
  .aiBubble {
    font-size: 14px;
  }

  .aiSendBar {
    gap: 8px;
    padding: 10px 12px;
  }

  .aiSendBtn {
    height: 36px;
    padding: 0 16px;
  }
}
</style>
