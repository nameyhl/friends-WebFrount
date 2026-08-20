---
name: "fe-circle"
description: "前端圈子管理：圈子列表、创建、绑定成员、切换选中圈子、无圈子引导。Invoke when 用户涉及圈子创建/绑定/切换/列表加载，或排查 x-circle-id 请求头、circleStore、noCircle 跳转相关问题。"
---

# 前端圈子管理 (fe-circle)

老友记以「圈子」为单位组织数据，登录后必须选中一个圈子才能进入主功能。本模块负责圈子的获取、切换与绑定管理。

## 涉及文件

- 页面
  - [src/views/circle/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/circle/index.vue)（含 [addForm.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/circle/components/addForm.vue)、[bindForm.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/circle/components/bindForm.vue)）
  - [src/views/noCircle/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/noCircle/index.vue)（无圈子引导页）
  - [src/views/home/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/home/index.vue)（容器，含 [circleItem.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/home/components/circleItem.vue)）
- 侧边栏：[src/components/siderMenu/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/components/siderMenu/index.vue)
- 状态：[src/stores/circle.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/stores/circle.js)
- API：[src/api/circle.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/circle.js)、[src/api/bindApi.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/bindApi.js)
- 路由：`/circle`、`/noCircle`、`/home`

## 核心逻辑

### circleStore

- `circleList`：当前用户绑定的圈子
- `checkedCircle`：当前选中的圈子（含 `circleId`/`id`）
- `getCircleList(userId)`：拉取列表；若为空 reject `'您暂无圈子'`；若 localStorage 中选中的圈子已不在列表，回退选中第一个
- `setCheckedCircle(circle)`：手动切换
- `clear()`：清空（登出/401 时调用）
- 开启 `persist: true`

### 请求头注入

[src/api/index.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/index.js) 每次请求自动写入 `x-circle-id: checkedCircle.circleId`，后端通过 [CircleIdMiddleware](file:///c:/Users/yyy/Desktop/11/friends/friends-backed/middlewares/circleId.middleware.js) 读取并挂到 `req.circleId`。

### 圈子为空流程

`getCircleList` 返回空数组时，前端 `ElMessage.warning('您暂无圈子')` 并 reject，引导用户到 `/noCircle` 创建/绑定圈子。

## 常见排查

- 接口报「请求头中缺少 x-circle-id」→ checkedCircle 为 null，检查登录后是否调用 getCircleList、是否切换选中
- 切换圈子后旧数据未刷新 → 业务页面依赖 checkedCircle，需监听其变化重新拉取
- 刷新后选中圈子丢失 → 检查 circleStore persist 与回退选中逻辑
