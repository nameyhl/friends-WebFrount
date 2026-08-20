---
name: "fe-chat-ai"
description: "前端聊天室与AI助手：WebSocket圈子群聊、SSE流式AI对话。Invoke when 用户涉及聊天室/在线用户/正在输入/AI对话/流式输出/markdown渲染，或排查 ws.util、aiApi、socket 连接、SSE 相关问题。"
---

# 前端聊天与AI (fe-chat-ai)

两类实时交互：基于原生 WebSocket 的圈子群聊，以及基于 SSE（Server-Sent Events）的流式 AI 对话。

## 涉及文件

- 聊天室：[src/views/chatHome/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/chatHome/index.vue)
- AI 助手：[src/views/aiHome/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/aiHome/index.vue)
- WS 客户端：[src/utils/ws.util.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/utils/ws.util.js)（`ChatClient`）
- API：[src/api/aiApi.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/aiApi.js)
- 依赖：`socket.io-client`（已安装，但 ws.util 实际使用原生 `WebSocket`）、`marked` + `highlight.js`（AI 回复 markdown 渲染）
- 路由：`/chatHome`、`/aiHome`

## 核心逻辑

### WebSocket 聊天（ChatClient）

连接地址：`ws://localhost:3001/<circleId>?token=<token>`

- 构造时传入 `circleId`、`token`，提供 `onConnected`/`onMessage`/`onSystem`/`onUserList`/`onError` 回调
- `connect()` 返回 Promise，收到 `connected` 消息后 resolve
- `sendMessage(content)`：发 `{type:'message', content}`
- `sendTyping(isTyping)`：发正在输入状态
- `disconnect()`：关闭连接

消息类型：`connected` / `message` / `system` / `userList` / `error`。

> 注意：地址当前硬编码为 `ws://localhost:3001`，部署到非本地环境需改为相对地址或配置项。

### SSE 流式 AI 对话

- `POST /api/aiChat/stream`，body：`{ userMessage, history }`
- 响应 `Content-Type: text/event-stream`，每条 `data: {chunk|done|error}`
- 前端通过 `fetch` + `ReadableStream` 或 `EventSource` 读取，边读边拼接到对话区
- AI 回复支持 markdown：用 `marked` 解析、`highlight.js` 高亮代码块

### 后端 Agent 行为

后端 [agent.js](file:///c:/Users/yyy/Desktop/11/friends/friends-backed/utils/agent.js) 是美食推荐 Agent，最多迭代 5 次：收集城市+美食类型 → 调用 `search_restaurants` 工具 → 分析结果推荐 3 家。前端提问时若信息不足，AI 会反问（最多 2 次）。

## 常见排查

- WS 连不上 → 检查 circleId、token 是否有效（后端会校验 JWT），端口是否 3001
- 收不到消息 → 确认 `onMessage` 已注册、`connect()` Promise 已 resolve
- AI 不流式输出 → 检查是否用 `fetch` 读取 stream（axios 默认不流式），响应头是否 `text/event-stream`
- AI 重复输出 → 后端有去重逻辑，若仍重复检查 onChunk 回调是否多次注册
