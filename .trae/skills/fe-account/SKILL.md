---
name: "fe-account"
description: "前端账号体系：登录、注册、个人信息维护与头像上传。Invoke when 用户涉及登录/注册/登出/修改资料/上传头像，或排查 401 鉴权、token、userStore 持久化相关问题。"
---

# 前端账号体系 (fe-account)

负责老友记 Web 前端的用户身份相关页面与状态：登录、注册、个人信息、头像。

## 涉及文件

- 页面
  - [src/views/login/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/login/index.vue)
  - [src/views/register/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/register/index.vue)
  - [src/views/userInfo/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/userInfo/index.vue)
- 状态：[src/stores/user.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/stores/user.js)（Pinia + persist）
- API：[src/api/userApi.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/userApi.js)
- 路由：[src/router/index.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/router/index.js)（`/login`、`/register`、`/userInfo`）

## 核心逻辑

### userStore

- `user`：登录返回的用户对象（含 `token`、`isSuperAdmin`）
- `isSuperAdmin`：超级管理员标记，由 `isSuperAdmin` 字段（1/0）映射
- `login(data)`：写入 user 并设置管理员标记
- `logout()`：清空 user 与标记
- 开启 `persist: true`，登录态写入 localStorage

### 请求拦截

[src/api/index.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/index.js) 自动注入：

- `Authorization: Bearer <token>`（来自 userStore）
- 响应 `code === 401` → 调用 `circleStore.clear()` + `userStore.logout()` + 跳转 `/login`

### 头像上传

走 `POST /api/user/uploadAvatar`，字段名 `file`，使用 Element Plus `el-upload`；后端返回更新后的用户对象。

## 常见排查

- 登录后接口全 401 → 检查 userStore 是否持久化、token 是否被清空、请求拦截是否注入 Authorization
- 刷新后登录态丢失 → 检查 Pinia persist 插件是否在 [main.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/main.js) 注册
- 头像不刷新 → 后端返回路径以 `/file/...` 开头，需确认 vite 代理 `/file` 到文件服务（默认 2912）
