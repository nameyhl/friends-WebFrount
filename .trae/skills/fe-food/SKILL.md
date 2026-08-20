---
name: "fe-food"
description: "前端美食店铺：店铺列表、新增、详情、用户评分。Invoke when 用户涉及店铺收藏/评分/详情/列表，或排查 lightStore、recommendIndex、userStoreRating 相关问题。"
---

# 前端美食店铺 (fe-food)

「吃什么呢」模块：圈子成员共同维护一份店铺清单，互相评分、留评价。

## 涉及文件

- 页面：[src/views/foodStore/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/foodStore/index.vue)
- 子组件
  - [addStore.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/foodStore/component/addStore.vue)（新增店铺）
  - [storeCard.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/foodStore/component/storeCard.vue)（店铺卡片）
  - [storeList.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/foodStore/component/storeList.vue)（列表）
  - [storeDetial.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/foodStore/component/storeDetial.vue)（详情）
- 状态：[src/stores/store.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/stores/store.js)
- API：[src/api/store.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/store.js)
- 路由：`/foodStore`

## 核心逻辑

### 店铺字段（light_store 表）

`name`、`location`（经纬度串）、`opentime`、`rating`（高德评分）、`address`、`recommendIndex`（小组评分）、`photos`（JSON 字符串数组）、`tags`、`comment`、`creatorId`、`circleMapId`。

### 主要接口

- `POST /api/store/create`：新增店铺（需 `x-circle-id`）
- `GET /api/store/getLightStoreByCircleMapId/:circleMapId`：按点位取店铺
- `GET /api/store/getRecommendIndex/:storeId`：取某店铺的小组评分
- `PUT /api/store/updateRating`：当前用户给店铺评分（写 `user_store_rating` 表）

### 评分聚合

后端 `user_store_rating` 记录每个用户对每家店的评分，`recommendIndex` 为小组综合评分，详情页展示成员各自评分与均值。

## 常见排查

- 店铺图片不显示 → `photos` 是 JSON 字符串，需 `JSON.parse` 后取 `url`
- 评分不更新 → 检查 `updateRating` 是否带 storeId、userId，以及详情页是否重新拉取 `getRecommendIndex`
- 列表为空 → 检查 `circleMapId` 是否正确（店铺按点位归属）
