---
name: "fe-map-album"
description: "前端地图与相册：好友地图点位、圈子相册、时间回忆。Invoke when 用户涉及地图打点/图片上传浏览/相册/时间回忆，或排查高德地图、circleMap、imgStore、file 上传相关问题。"
---

# 前端地图与相册 (fe-map-album)

围绕「圈子地图点位」展开的三类功能：在地图上点亮共同位置、按点位上传/浏览图片、按时间线回忆过往图片。

## 涉及文件

- 好友地图：[src/views/friendsMap/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/friendsMap/index.vue)
- 好友相册：[src/views/imgStore/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/imgStore/index.vue)（含 [imgItem.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/imgStore/components/imgItem.vue)）
- 时间回忆：[src/views/timeRecall/index.vue](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/views/timeRecall/index.vue)
- 图片组件：[src/components/fsImg/](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/components/fsImg)（imgList、imgPreview、uploadImgForm）
- 地图 marker：[src/assets/imgs/](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/assets/imgs)（darkMarker.png、lightMarker.png）
- API：[src/api/circleMap.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/circleMap.js)、[src/api/file.js](file:///c:/Users/yyy/Desktop/11/friends/friends-WebFrount/src/api/file.js)
- 路由：`/friendsMap`、`/imgStore`、`/timeRecall`

## 核心逻辑

### 地图点位（circleMap）

- 创建点位需 `latitude`、`longitude`（后端 [createCircleMapValidate](file:///c:/Users/yyy/Desktop/11/friends/friends-backed/configs/validate.config.js) 校验）
- 圈子 ID 由请求头 `x-circle-id` 注入，后端将 `circleId` 与点位绑定
- 地图使用高德 JS API，开发环境通过 vite 代理 `/map → https://restapi.amap.com/v3`

### 图片上传（file）

- `POST /api/file/upload`，字段名 `file` 或 `files`（最多各 10 个），需带表单字段 `circleMapId`
- 后端 [multerStorage](file:///c:/Users/yyy/Desktop/11/friends/friends-backed/configs/multer.config.js) 按 `circleMapId` 分目录存放
- 仅允许 jpg/jpeg/png/gif/webp/bmp/svg，中文文件名自动转码
- 返回 `fileUrls` 数组，路径形如 `/file/<circleMapId>/<filename>`

### 相册与时间回忆

- `GET /api/file/getFile`：取当前圈子所有图片（按 `x-circle-id`）
- `GET /api/file/getPictureTime`：取图片时间戳，用于时间回忆时间轴
- `GET /api/file/getPictureList`：按时间范围筛选
- `GET /api/file/getPictureByCircleMapId/:circleMapId`：取某点位下的图片

## 常见排查

- 图片 404 → 路径 `/file/...` 是否被 vite 代理到文件服务（默认 2912），生产环境检查 nginx 静态映射
- 上传报「不支持的文件字段名」→ 字段名必须用 `file` 或 `files`
- 地图不显示 → 高德 key 是否配置、`/map` 代理是否生效、marker 图片路径
