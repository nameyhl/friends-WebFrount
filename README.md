# 老友记 Web 前端 (friends-WebFrount)

「老友记」是一个面向朋友圈子的社交应用 Web 端，集成了圈子管理、好友地图、相册、时间回忆、美食店铺、聊天室、智能 AI 助手与活动发布等功能。

## 技术栈

| 分类 | 技术 |
| --- | --- |
| 框架 | Vue 3（`<script setup>`） |
| 构建工具 | Vite 8 |
| UI 组件库 | Element Plus（中文语言包） |
| 状态管理 | Pinia + pinia-plugin-persistedstate（持久化） |
| 路由 | Vue Router 5 |
| HTTP 请求 | axios |
| WebSocket | socket.io-client |
| 时间处理 | dayjs |
| Markdown | marked + highlight.js |
| 样式 | SCSS + CSS Modules |
| 代码规范 | ESLint + oxlint + Prettier |

## 功能模块

| 模块 | 路由 | 说明 |
| --- | --- | --- |
| 登录 / 注册 | `/login`、`/register` | 账号体系 |
| 老友圈 | `/circle` | 圈子的创建、绑定、切换 |
| 好友地图 | `/friendsMap` | 在地图上点亮圈子共同位置 |
| 好友相册 | `/imgStore` | 圈子内图片上传与浏览 |
| 时间回忆 | `/timeRecall` | 时间线形式回顾往事 |
| 吃什么呢 | `/foodStore` | 店铺收藏、评分、详情 |
| 聊天室 | `/chatHome` | 基于 WebSocket 的实时群聊 |
| 智能助手 | `/aiHome` | 流式 AI 对话（支持工具调用） |
| 发布活动 | `/activity` | 圈子活动发布、地图展示 |
| 个人信息 | `/userInfo` | 用户资料维护 |

## 目录结构

```
src/
├── api/                  # axios 实例与分类 API（userApi、circle、store、activity、aiApi 等）
├── assets/
│   ├── imgs/             # 地图 marker 等图片
│   └── styles/          # 全局 SCSS（global.scss）
├── components/           # 公共组件（fsImg、fsTable、goBack、siderMenu、SmartTooltip）
├── directives/          # 自定义指令（tooltipOverflow）
├── plugin/              # dayjs 等插件初始化
├── router/              # 路由配置
├── stores/              # Pinia store（user、circle、store）
├── utils/               # 工具函数（dayjs、db、ws）
├── views/               # 页面视图
├── App.vue
└── main.js              # 入口：注册 Element Plus / Pinia / Router / 全局指令
```

## 环境要求

- Node.js `^20.19.0` 或 `>=22.12.0`
- 推荐使用 VS Code + [Vue 官方插件](https://marketplace.visualstudio.com/items?itemName=Vue.volar)（请禁用 Vetur）

## 本地开发

```sh
# 安装依赖
npm install

# 启动开发服务（默认端口 5175，监听 0.0.0.0）
npm run dev
```

### 代理配置

[vite.config.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/vite.config.js) 中配置了以下代理，便于前后端联调：

| 前缀 | 目标 | 用途 |
| --- | --- | --- |
| `/api` | `http://localhost:3001` | 后端业务接口 |
| `/map` | `https://restapi.amap.com/v3` | 高德地图 API |
| `/file` | `http://localhost:2912` | 文件服务 |

### 请求拦截说明

[src/api/index.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/index.js) 中：

- 自动在请求头注入 `Authorization: Bearer <token>`（来自 userStore）
- 自动注入 `x-circle-id`（来自当前选中的 circleStore）
- 响应 401 时清除登录态并跳转登录页

## 构建

```sh
# 生产构建
npm run build

# 本地预览构建产物
npm run preview
```

## 代码规范

```sh
# 同时运行 oxlint 与 eslint 修复
npm run lint

# 仅格式化 src 目录
npm run format
```

## 推荐浏览器工具

- Chromium 系浏览器：安装 [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)，并在 DevTools 中开启 Custom Object Formatter
- Firefox：安装 [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/) 并开启 Custom Object Formatter
