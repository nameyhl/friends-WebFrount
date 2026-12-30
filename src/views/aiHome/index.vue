<script setup>
import { marked } from 'marked'
import hljs from 'highlight.js'
import AiApi from '@/api/aiApi'
import { ref, onMounted, nextTick } from 'vue'
import dayjs from 'dayjs'
import ActionCard from './components/ActionCard.vue'
import ClarifyCard from './components/ClarifyCard.vue'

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
        // 追问卡同样按有效期降级，避免刷新后还停在一张早已失效的问题上
        const clarifies = (item.clarifies || []).map((clarify) => {
          const expired =
            clarify.status === 'pending' &&
            clarify.expireAt &&
            new Date(clarify.expireAt).getTime() < Date.now()
          return expired ? { ...clarify, status: 'expired' } : clarify
        })
        // 修复历史遗留的空回答，避免刷新后永久显示"正在思考…"
        const answerData =
          !item.answerData && !actions.length && !clarifies.length
            ? '助手没有返回内容，请重试。'
            : item.answerData
        return {
          ...item,
          actions,
          clarifies,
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

// 已回答/跳过的追问卡不再展示：用户答完就收起，避免和活动确认卡抢占版面
const pendingClarifies = (item) => (item.clarifies || []).filter((c) => c.status === 'pending')

// 追问卡片实例，用于请求结束后解除按钮 loading
const clarifyRefs = {}
const setClarifyRef = (id) => (el) => {
  if (el) clarifyRefs[id] = el
  else delete clarifyRefs[id]
}
const releaseClarifyCards = () => {
  Object.values(clarifyRefs).forEach((card) => card?.release?.())
}

/**
 * 统一的流式执行器：首次提问与回答追问共用，chunk 一律追加到同一个 message
 * 这样「提问 → 回答 → 继续输出」全程只有一条助手气泡
 * @param {Function} invoke 接收 6 个回调并返回 Promise
 * @param {*} msg 当前消息对象
 * @param {*} options { onFail }
 */
const runStream = async (invoke, msg, options = {}) => {
  await invoke(
    // onChunk
    (chunk) => {
      msg.answerData += chunk
      msg.renderedAnswer = renderMarkdown(msg.answerData)
      if (!isUserScrolled.value) scrollToBottom()
    },
    // onDone
    () => {
      if (msg && !msg.answerData && !msg.actions?.length && !msg.clarifies?.length) {
        msg.answerData = '助手没有返回内容，请重试。'
        msg.renderedAnswer = renderMarkdown(msg.answerData)
      }
      sendLoading.value = false
      releaseClarifyCards()
      saveHistory()
      if (!isUserScrolled.value) scrollToBottom()
    },
    // onError
    (error, payload) => {
      const text = `助手暂时不可用：${error || '请稍后重试'}`
      if (msg) {
        msg.answerData = msg.answerData ? `${msg.answerData}\n\n> ${text}` : text
        msg.renderedAnswer = renderMarkdown(msg.answerData)
      }
      sendLoading.value = false
      releaseClarifyCards()
      saveHistory()
      if (!isUserScrolled.value) scrollToBottom()
      options.onFail?.(error, payload)
      console.error('错误:', error)
    },
    // onAction
    (action) => {
      msg.actions.push({ ...action, status: 'pending' })
      if (!isUserScrolled.value) scrollToBottom()
    },
    // onClarify
    (clarify) => {
      msg.sessionId = clarify.sessionId
      msg.clarifies.push({ ...clarify, status: 'pending' })
      nextTick(() => {
        if (!isUserScrolled.value) scrollToBottom()
      })
    },
    // onAwaiting：本轮挂起，等人回答，先关掉输入框 loading
    () => {
      sendLoading.value = false
      saveHistory()
    },
  )
}

// 调用ai接口（首次提问）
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
    clarifies: [],
    sessionId: null,
    timestamp: Date.now(),
  }
  history.value.push(newMessage)

  // 格式化历史消息传递给后端
  const formattedHistory = formatHistoryForAI()

  // 如果用户没有手动滚动，自动滚到底部
  if (!isUserScrolled.value) {
    scrollToBottom()
  }

  await runStream(
    (...args) =>
      AiApi.callAiStream(
        { userMessage: input, history: formattedHistory },
        ...args,
      ),
    newMessage,
  )
}

/**
 * 回答追问：不新增消息，继续输出到同一条气泡
 */
const onClarifySubmit = async (msg, clarify, { answers }) => {
  const snapshot = { ...answers }
  clarify.status = 'answered'
  clarify.answers = snapshot
  saveHistory()

  sendLoading.value = true
  await runStream(
    (...args) =>
      AiApi.resumeStream(
        { sessionId: msg.sessionId, clarifyId: clarify.clarifyId, answers: snapshot },
        ...args,
      ),
    msg,
    {
      onFail: (error, payload) => {
        // 会话/问题失效：卡片回落为失效态，避免用户反复点一个不可能成功的提交
        const code = payload?.code || 0
        const expired =
          code === 40400 ||
          code === 40000 ||
          String(error || '').includes('过期') ||
          String(error || '').includes('已提交')
        clarify.status = expired ? 'expired' : 'pending'
        if (!expired) clarify.answers = null
        saveHistory()
      },
    },
  )
}

/**
 * 跳过追问
 */
const onClarifySkip = async (msg, clarify) => {
  clarify.status = 'skipped'
  saveHistory()

  sendLoading.value = true
  await runStream(
    (...args) =>
      AiApi.skipClarify(clarify.clarifyId, msg.sessionId, ...args),
    msg,
    {
      onFail: (error, payload) => {
        const code = payload?.code || 0
        const expired =
          code === 40400 || String(error || '').includes('过期')
        clarify.status = expired ? 'expired' : 'pending'
        saveHistory()
      },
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
                    (item.actions?.length
                      ? '已为你准备好操作，请在下方确认。'
                      : item.clarifies?.length
                        ? '有个信息想和你确认一下。'
                        : '正在思考…')
                  "
                ></div>
                <ClarifyCard
                  v-for="clarify in pendingClarifies(item)"
                  :key="clarify.clarifyId"
                  :ref="setClarifyRef(clarify.clarifyId)"
                  :clarify="clarify"
                  :disabled="sendLoading"
                  @submit="onClarifySubmit(item, clarify, $event)"
                  @skip="onClarifySkip(item, clarify)"
                />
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
