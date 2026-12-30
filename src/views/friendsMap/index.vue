<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import circleMapApi from '@/api/circleMap'
import circleApi from '@/api/circle'
import stores from '@/stores/index.js'
import PhotoDrawer from './components/PhotoDrawer.vue'
import PointDetailDrawer from './components/PointDetailDrawer.vue'
import FootprintReportDialog from './components/FootprintReportDialog.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { homeRoutes } from '@/router/index.js'
import {
  Bell,
  Calendar,
  ChatDotRound,
  Clock,
  Location,
  MagicStick,
  Picture,
  Shop,
  UserFilled,
} from '@element-plus/icons-vue'

const AMAP_JS_KEY = import.meta.env.VITE_AMAP_JS_KEY

const { isMobile } = useBreakpoint()

const circleStore = stores.useCircleStore()
const interactionStore = stores.usePointInteractionStore()
const router = useRouter()
const route = useRoute()

const mapContainer = ref(null)
const mapLoading = ref(true)
const mapError = ref(false)
const mapErrorMessage = ref('地图加载失败，请检查网络后重试')
const mapAddressList = ref([])
const stats = ref({ cities: 0, spots: 0, photos: 0 })
const photoCountMap = ref({})

let mapInstance = null
let clickHandler = null
let currentInfoWindow = null
let lastActiveEl = null
const markerMap = new Map()
const aggregateList = ref([])
const CITY_ZOOM = 9
const STREET_ZOOM = 13
let markerMode = 'city'

const DEFAULT_CENTER = [105.397428, 38.04623]

// 断点切换时地图容器尺寸变化，需要让高德地图重新计算
watch(isMobile, () => {
  setTimeout(() => mapInstance?.resize?.(), 80)
})

const cityAggregates = computed(() => aggregateList.value.filter((item) => item.level === 'city'))
const streetAggregates = computed(() => aggregateList.value.filter((item) => item.level === 'street'))

const normalizeAddress = (address) => String(address || '').replace(/\s+/g, '')

const distanceInMeters = ([lng1, lat1], [lng2, lat2]) => {
  const values = [lng1, lat1, lng2, lat2].map(Number)
  if (values.some((item) => !Number.isFinite(item))) return Infinity
  const earthRadius = 6371000
  const toRad = (value) => (value * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * earthRadius * Math.asin(Math.sqrt(a))
}

const resolveMarkerMode = (zoom) => {
  if (zoom < CITY_ZOOM) return 'city'
  if (zoom < STREET_ZOOM) return streetAggregates.value.length ? 'street' : 'city'
  return 'point'
}

const markerKey = (data, type) => `${type}:${data.key || data.id || data.city || data.street}`

const shortAddress = (address) => {
  const text = normalizeAddress(address)
  return text.length > 10 ? `${text.slice(0, 10)}…` : text
}

const formatDate = (value) => {
  if (!value) return '未知时间'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// 加载高德地图 JS API
const loadAmap = () => {
  return new Promise((resolve, reject) => {
    if (!AMAP_JS_KEY) {
      reject(new Error('未配置 VITE_AMAP_JS_KEY'))
      return
    }
    if (window.AMap) {
      resolve(window.AMap)
      return
    }
    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(AMAP_JS_KEY)}`
    script.onload = () => {
      if (window.AMap) {
        resolve(window.AMap)
      } else {
        reject(new Error('高德地图 SDK 未初始化，请检查 VITE_AMAP_JS_KEY 是否有效'))
      }
    }
    script.onerror = () => reject(new Error('高德地图 SDK 加载失败，请检查网络和 Key 配置'))
    document.head.appendChild(script)
  })
}

// 逆地理编码：点击位置转省市区街道详细地址
const reverseGeocode = async ([lng, lat]) => {
  const response = await circleMapApi.reverseGeocode(`${lng},${lat}`)
  const result = response.data || {}
  if (result.status !== '1') {
    throw new Error(result.info || '地址解析失败')
  }
  const regeocode = result.regeocode || {}
  const component = regeocode.addressComponent || {}
  const text = (value) => (typeof value === 'string' ? value.trim() : '')
  const province = text(component.province)
  let city = ''
  if (Array.isArray(component.city)) {
    city = text(component.city[0])
  } else {
    city = text(component.city)
  }
  const district = text(component.district)
  const township = text(component.township)
  const street = text(component.street)
  const formattedAddress = text(regeocode.formatted_address)
  const address = formattedAddress || [province, city, district, township, street].filter(Boolean).join('')
  if (!address) {
    throw new Error('未获取到地址')
  }
  return {
    address,
    province,
    city: city || province,
    district,
    township,
    street,
    locationLevel: township || street ? 'street' : 'city',
  }
}

// 生成地图 Pin（DOM 构建，避免拼接 HTML）
const buildPinElement = (data, type = 'point') => {
  const el = document.createElement('div')
  el.className = `map-pin ${type === 'city' ? 'city-pin' : ''} ${type === 'street' ? 'street-pin' : ''}`

  const dot = document.createElement('div')
  dot.className = 'dot'

  const label = document.createElement('div')
  label.className = 'label'
  let text = ''
  if (type === 'city') text = data.city || '未知城市'
  else if (type === 'street') text = data.street || '未知街道'
  else text = shortAddress(data.address || data.formatted_address || '未命名地点')
  label.appendChild(document.createTextNode(text))

  let badge = ''
  if (type === 'city') badge = `${data.streetCount || 0} 街道`
  else if (type === 'street') badge = `${data.pointCount || 0} 地点`
  else if (photoCountMap.value[data.id]) badge = String(photoCountMap.value[data.id])
  if (badge) {
    const count = document.createElement('b')
    count.textContent = badge
    label.appendChild(count)
  }

  el.appendChild(dot)
  el.appendChild(label)
  return el
}

const refreshMarkerLabel = (id) => {
  const marker = markerMap.get(`point:${id}`)
  const el = marker?.getContent?.()
  if (!el) return
  const label = el.querySelector('.label')
  if (!label) return
  let countEl = label.querySelector('b')
  const count = photoCountMap.value[id]
  if (!count) {
    if (countEl) countEl.remove()
    return
  }
  if (!countEl) {
    countEl = document.createElement('b')
    label.appendChild(countEl)
  }
  countEl.textContent = String(count)
}

const buildInfoElement = (data, photoCount, type = 'point') => {
  const wrap = document.createElement('div')
  wrap.className = 'map-info'

  const title = document.createElement('div')
  title.className = 'map-info-title'
  if (type === 'city') title.textContent = data.city || '未命名城市'
  else if (type === 'street') title.textContent = data.street || '未命名街道'
  else title.textContent = data.address || '未命名地点'

  const desc = document.createElement('div')
  desc.className = 'map-info-desc'
  if (type === 'city') desc.textContent = `${data.pointCount || 0} 个地点 · ${data.streetCount || 0} 个街道`
  else if (type === 'street') desc.textContent = `${data.city || ''} · ${data.pointCount || 0} 个地点`
  else desc.textContent = data.description || '暂无描述'

  const meta = document.createElement('div')
  meta.className = 'map-info-meta'
  if (type === 'point') {
    const counts = interactionStore.get(data.id)
    meta.textContent = `点亮于 ${formatDate(data.latestCreatedAt || data.createdAt)} · ${photoCount} 张照片 · ${counts.commentCount} 条评论 · ${counts.wantCount} 人想去`
  } else {
    meta.textContent = `点亮于 ${formatDate(data.latestCreatedAt || data.createdAt)} · ${photoCount} 张照片`
  }

  const actions = document.createElement('div')
  actions.className = 'map-info-actions'

  const checkBtn = document.createElement('button')
  checkBtn.type = 'button'
  checkBtn.className = 'map-info-btn primary'
  checkBtn.textContent = type === 'city' ? '查看城市图片' : type === 'street' ? '查看街道图片' : '查看图片'
  checkBtn.addEventListener('click', () => {
    if (type === 'city') return checkCityDetail(data.city)
    if (type === 'street') return checkStreetDetail(data)
    return checkDetail(data.id, data.address)
  })

  if (type === 'point') {
    const detailBtn = document.createElement('button')
    detailBtn.type = 'button'
    detailBtn.className = 'map-info-btn'
    detailBtn.textContent = '详情'
    detailBtn.addEventListener('click', () => openPointDetail(data))
    actions.appendChild(detailBtn)

    const deleteBtn = document.createElement('button')
    deleteBtn.type = 'button'
    deleteBtn.className = 'map-info-btn danger'
    deleteBtn.textContent = '删除'
    deleteBtn.addEventListener('click', () => deleteCircleMap(data))
    actions.appendChild(deleteBtn)
  }

  actions.insertBefore(checkBtn, actions.firstChild)
  wrap.appendChild(title)
  wrap.appendChild(desc)
  wrap.appendChild(meta)
  wrap.appendChild(actions)
  return wrap
}

const openLocationInfo = async (data, type = 'point', options = {}) => {
  const marker = markerMap.get(markerKey(data, type))
  const contentEl = marker?.getContent?.()
  if (contentEl) {
    if (lastActiveEl && lastActiveEl !== contentEl) {
      lastActiveEl.classList.remove('is-active')
    }
    lastActiveEl = contentEl
    lastActiveEl.classList.add('is-active')
  }

  let pictureCount = 0
  if (type === 'city' || type === 'street') {
    pictureCount = Number(data.photoCount) || 0
  } else {
    // 首屏已由 /circleMap/points 返回 photoCount，禁止逐点再查
    pictureCount = interactionStore.get(data.id).photoCount
  }

  if (currentInfoWindow) currentInfoWindow.close()
  const pinHeight = contentEl?.offsetHeight || 52
  currentInfoWindow = new window.AMap.InfoWindow({
    content: buildInfoElement(data, pictureCount, type),
    offset: new window.AMap.Pixel(0, -(pinHeight + 10)),
    ...options,
  })
  currentInfoWindow.open(mapInstance, [Number(data.longitude), Number(data.latitude)])
}

const cityKeyOf = (item) => item.city || item.province || item.address

// 点击城市图钉：按该城市所有点位的范围放大，并切换到街道层级
const zoomIntoCity = (data) => {
  if (!mapInstance) return
  const points = mapAddressList.value.filter((item) => (
    cityKeyOf(item) === data.city
    && Number.isFinite(Number(item.longitude))
    && Number.isFinite(Number(item.latitude))
  ))
  if (!points.length) return
  const lngs = points.map((item) => Number(item.longitude))
  const lats = points.map((item) => Number(item.latitude))
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)

  if (currentInfoWindow) {
    currentInfoWindow.close()
    currentInfoWindow = null
  }

  if (points.length === 1) {
    mapInstance.setZoomAndCenter(STREET_ZOOM - 1, [lngs[0], lats[0]], true)
  } else {
    mapInstance.setBounds(
      new window.AMap.Bounds([minLng, minLat], [maxLng, maxLat]),
      true,
      [80, 80, 140, 80],
      STREET_ZOOM - 1
    )
    // 城市内点位跨度过大时，保证至少进入街道层级
    if (mapInstance.getZoom() < CITY_ZOOM) {
      mapInstance.setZoomAndCenter(CITY_ZOOM, [(minLng + maxLng) / 2, (minLat + maxLat) / 2], true)
    }
  }
  renderMarkers()
}

// 点击街道图钉：按该街道所有点位的范围放大，并切换到地点层级（不弹信息窗体）
const zoomIntoStreet = (data) => {
  if (!mapInstance) return
  const points = mapAddressList.value.filter((item) => (
    cityKeyOf(item) === data.city
    && (item.district || '') === (data.district || '')
    && (item.township || '') === (data.township || '')
    && Number.isFinite(Number(item.longitude))
    && Number.isFinite(Number(item.latitude))
  ))
  if (!points.length) return
  const lngs = points.map((item) => Number(item.longitude))
  const lats = points.map((item) => Number(item.latitude))
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)

  if (currentInfoWindow) {
    currentInfoWindow.close()
    currentInfoWindow = null
  }

  if (points.length === 1) {
    mapInstance.setZoomAndCenter(STREET_ZOOM + 1, [lngs[0], lats[0]], true)
  } else {
    mapInstance.setBounds(
      new window.AMap.Bounds([minLng, minLat], [maxLng, maxLat]),
      true,
      [80, 80, 140, 80],
      STREET_ZOOM + 1
    )
    // 同街道点位跨度过大时，保证至少进入地点层级
    if (mapInstance.getZoom() < STREET_ZOOM) {
      mapInstance.setZoomAndCenter(STREET_ZOOM, [(minLng + maxLng) / 2, (minLat + maxLat) / 2], true)
    }
  }
  renderMarkers()
}

const addMarker = (data, type = 'point') => {
  if (!mapInstance || !data?.longitude || !data?.latitude) return
  const marker = new window.AMap.Marker({
    extData: data,
    position: [Number(data.longitude), Number(data.latitude)],
    anchor: 'bottom-center',
    title: type === 'city' ? data.city : type === 'street' ? data.street : data.address || '',
    content: buildPinElement(data, type),
  })
  marker.on('click', () => {
    if (type === 'city') return zoomIntoCity(data)
    if (type === 'street') return zoomIntoStreet(data)
    return openLocationInfo(data, 'point')
  })
  mapInstance.add(marker)
  markerMap.set(markerKey(data, type), marker)
}

const renderMarkers = (fit = false) => {
  if (!mapInstance) return
  mapInstance.clearMap()
  markerMap.clear()
  currentInfoWindow = null
  lastActiveEl = null
  markerMode = resolveMarkerMode(mapInstance.getZoom())
  const records = markerMode === 'city'
    ? cityAggregates.value
    : markerMode === 'street'
      ? streetAggregates.value
      : mapAddressList.value
  records.forEach((item) => addMarker(item, markerMode))
  if (fit) {
    const markers = [...markerMap.values()]
    if (markers.length) mapInstance.setFitView(markers, false, [80, 80, 140, 80], CITY_ZOOM - 1)
    else mapInstance.setZoomAndCenter(5, DEFAULT_CENTER)
  }
}

const clearMarkers = () => {
  if (mapInstance) {
    mapInstance.clearMap()
  }
  markerMap.clear()
  currentInfoWindow = null
  lastActiveEl = null
}

const refreshStats = async (list) => {
  const counts = {}
  let photos = 0
  list.forEach((item) => {
    const photoCount = Number(item.photoCount) || 0
    counts[item.id] = photoCount
    photos += photoCount
    // 首屏一次性把评论/想去计数灌入 store，供信息窗体与详情抽屉共用
    interactionStore.seed(item.id, item)
  })

  photoCountMap.value = counts
  stats.value = {
    cities: cityAggregates.value.length,
    spots: list.length,
    photos,
  }
}

const loadMapData = async () => {
  const [pointsRes, aggregateRes] = await Promise.all([
    circleMapApi.getPoints(),
    circleMapApi.getAggregate(),
  ])
  mapAddressList.value = pointsRes.data || []
  aggregateList.value = aggregateRes.data || []
  await refreshStats(mapAddressList.value)
}

const loadCircleMaps = async (fit = true) => {
  clearMarkers()
  await loadMapData()
  renderMarkers(fit)
}

// 消息中心深链：定位到指定地点或城市
const applyDeepLink = () => {
  if (!mapInstance || !mapAddressList.value.length) return false
  const pointId = route.query.pointId
  const city = route.query.city
  if (pointId) {
    const point = mapAddressList.value.find((item) => String(item.id) === String(pointId))
    if (!point) {
      ElMessage.warning('该地点不存在或已被删除')
      return false
    }
    const lng = Number(point.longitude)
    const lat = Number(point.latitude)
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return false
    mapInstance.setZoomAndCenter(STREET_ZOOM + 2, [lng, lat], true)
    renderMarkers()
    // 深链定位时不让信息窗自动平移视野，避免把中心从目标点挪开
    openLocationInfo(point, 'point', { autoMove: false })
    openPointDetail(point)
    return true
  }
  if (city) {
    const point = mapAddressList.value.find((item) => item.city === String(city))
    if (!point) return false
    mapInstance.setZoomAndCenter(STREET_ZOOM - 1, [Number(point.longitude), Number(point.latitude)], true)
    renderMarkers()
    return true
  }
  return false
}

const initMap = async () => {
  mapLoading.value = true
  mapError.value = false
  mapErrorMessage.value = '地图加载失败，请检查网络后重试'
  try {
    await loadAmap()
    if (mapInstance) {
      mapInstance.destroy()
      mapInstance = null
    }
    mapInstance = new window.AMap.Map(mapContainer.value, {
      zoom: 5,
      center: DEFAULT_CENTER,
      viewMode: '3D',
      mapStyle: 'amap://styles/whitesmoke',
      zooms: [3, 18],
    })
    // 手机端隐藏工具条，保留手势缩放 / 拖动
    if (!isMobile.value) {
      window.AMap.plugin(['AMap.ToolBar'], () => {
        if (!mapInstance) return
        mapInstance.addControl(new window.AMap.ToolBar({
          position: { right: '24px', bottom: '140px' },
        }))
      })
    }
    mapInstance.on('click', () => {
      if (mapInstance) mapInstance.clearInfoWindow()
    })
    mapInstance.on('zoomchange', () => {
      if (!mapInstance) return
      if (resolveMarkerMode(mapInstance.getZoom()) !== markerMode) renderMarkers()
    })
    await loadCircleMaps(!route.query.pointId && !route.query.city)
    applyDeepLink()
  } catch (error) {
    console.error('地图初始化失败:', error)
    mapErrorMessage.value = error?.message || mapErrorMessage.value
    mapError.value = true
  } finally {
    mapLoading.value = false
  }
}

const retryInit = () => {
  initMap()
}

// 跳转相册 / 时间回忆
const toImgStore = () => {
  router.push({ name: 'imgStore' })
}

const toTimeRecall = () => {
  router.push({ name: 'timeRecall' })
}

// PC 底部导航：与侧边栏同源的全部目录（排除当前页），移动端沿用原来的精简按钮
const ICON_MAP = {
  Bell,
  Calendar,
  ChatDotRound,
  Clock,
  Location,
  MagicStick,
  Picture,
  Shop,
  UserFilled,
}

const navDirs = computed(() => {
  const list = homeRoutes
    .filter((item) => item.showMenu && item.name !== 'friendsMap')
    .map((item) => ({
      name: item.name,
      label: item.pathName,
      path: item.path,
      icon: ICON_MAP[item.icon] || Location,
    }))
  // 老友圈不在路由表时补上（与 SiderMenu 的兜底一致）
  if (!list.some((item) => item.name === 'circle')) {
    list.push({ name: 'circle', label: '老友圈', path: '/circle', icon: UserFilled })
  }
  return list
})

const goDir = (path) => router.push(path)

const isUnlock = ref(false)
const unlockForm = ref({
  address: '',
  description: '',
  latitude: '',
  longitude: '',
  visibility: 'circle',
  visibleUserIds: [],
})
const unlockRules = ref({
  address: [{ required: true, message: '请输入地点', trigger: 'blur' }],
})
const unlockFormRef = ref(null)
const openUnlockDialog = ref(false)
const circleMembers = ref([])
const memberLoading = ref(false)

// 加载圈子成员，供「指定成员」可见范围勾选
const loadCircleMembers = async () => {
  if (circleMembers.value.length || memberLoading.value) return
  memberLoading.value = true
  try {
    const res = await circleApi.getCircleUserList()
    circleMembers.value = (res.data || []).map((item) => ({
      userId: item.userId,
      name: item.nickname || item.username || '圈友',
    }))
  } catch (error) {
    console.error('圈子成员加载失败:', error)
  } finally {
    memberLoading.value = false
  }
}

const unlockMap = () => {
  if (isUnlock.value || !mapInstance) return
  isUnlock.value = true
  loadCircleMembers()
  ElMessage.info('点击地图任意位置，标记一段共同足迹')

  clickHandler = async (e) => {
    const lng = e.lnglat.getLng()
    const lat = e.lnglat.getLat()
    try {
      const location = await reverseGeocode([lng, lat])
      const isDuplicated = mapAddressList.value.some((item) => (
        distanceInMeters([lng, lat], [item.longitude, item.latitude]) < 50
      ))
      if (isDuplicated) {
        ElMessage.warning('该地点已点亮，可直接在地图上查看')
        return
      }
      unlockForm.value = {
        latitude: lat,
        longitude: lng,
        address: location.address,
        description: '',
        visibility: 'circle',
        visibleUserIds: [],
      }
      openUnlockDialog.value = true
    } catch (error) {
      console.error('逆地理编码失败:', error)
      ElMessage.error(error?.message || '地址解析失败，请稍后重试')
    }
  }

  mapInstance.on('click', clickHandler)
}

const overUnlock = () => {
  isUnlock.value = false
  if (clickHandler && mapInstance) {
    mapInstance.off('click', clickHandler)
    clickHandler = null
  }
}

const submitUnlockForm = async () => {
  await unlockFormRef.value.validate()
  try {
    const res = await circleMapApi.createCircleMap({
      latitude: unlockForm.value.latitude,
      longitude: unlockForm.value.longitude,
      address: unlockForm.value.address,
      description: unlockForm.value.description,
      visibility: unlockForm.value.visibility,
      visibleUserIds: unlockForm.value.visibility === 'custom' ? unlockForm.value.visibleUserIds : [],
    })
    await loadMapData()
    mapInstance.setZoomAndCenter(STREET_ZOOM, [Number(res.data.longitude), Number(res.data.latitude)], true)
    renderMarkers()
    ElMessage.success('已点亮新足迹')
    closeUnlockDialog()
    overUnlock()
  } catch (error) {
    ElMessage.error(error?.message || '创建失败')
  }
}

const closeUnlockDialog = () => {
  openUnlockDialog.value = false
  unlockForm.value = {
    address: '',
    description: '',
    latitude: '',
    longitude: '',
    visibility: 'circle',
    visibleUserIds: [],
  }
}

// 删除点亮的地点
const deleteCircleMap = async (data) => {
  try {
    await ElMessageBox.confirm(
      `确定删除「${data.address || '该地点'}」的足迹吗？`,
      '删除足迹',
      {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      },
    )
  } catch (error) {
    return
  }

  try {
    await circleMapApi.deleteCircleMap(data.id)
    if (currentInfoWindow) {
      currentInfoWindow.close()
      currentInfoWindow = null
    }
    await loadMapData()
    renderMarkers()
    ElMessage.success('已删除该足迹')
  } catch (error) {
    ElMessage.error(error?.message || '删除失败')
  }
}

const photoDrawerOpen = ref(false)
const photoScope = ref({ entry: 'city' })
const pointDrawerOpen = ref(false)
const activePoint = ref(null)
const reportOpen = ref(false)

const openPointDetail = (data) => {
  activePoint.value = data
  pointDrawerOpen.value = true
}

const photoStreetOptions = computed(() =>
  streetAggregates.value.map((item) => ({
    key: item.key,
    label: item.street || `${item.district || ''}${item.township || ''}`,
    city: item.city,
    district: item.district,
    township: item.township,
  })),
)

const openPhotoDrawer = (scope) => {
  photoScope.value = scope
  photoDrawerOpen.value = true
}

const checkCityDetail = (city) => {
  openPhotoDrawer({ entry: 'city', city, label: city })
}

const checkStreetDetail = (item) => {
  const street = item.street || `${item.district || ''}${item.township || ''}`
  openPhotoDrawer({
    entry: 'street',
    city: item.city,
    district: item.district,
    township: item.township,
    street,
    label: street,
  })
}

const checkDetail = (id, address) => {
  openPhotoDrawer({ entry: 'point', circleMapId: id, address, label: address })
}

const handleGoLight = () => {
  photoDrawerOpen.value = false
  unlockMap()
}

watch(
  () => circleStore.checkedCircle?.circleId,
  async (newVal, oldVal) => {
    if (!newVal || newVal === oldVal || !mapInstance) return
    overUnlock()
    pointDrawerOpen.value = false
    activePoint.value = null
    interactionStore.reset()
    try {
      await loadCircleMaps()
      applyDeepLink()
    } catch (error) {
      console.error('圈子地点加载失败:', error)
      ElMessage.error('地点加载失败，请稍后重试')
    }
  },
)

// 同一页面内再次点击消息时，重新定位
watch(
  () => route.query.pointId,
  (pointId) => {
    if (pointId && mapInstance && mapAddressList.value.length) applyDeepLink()
  },
)

// 相册抽屉关闭后刷新照片计数（上传/删除会影响首屏统计）
watch(photoDrawerOpen, async (open, oldOpen) => {
  if (!open && oldOpen && mapInstance) {
    try {
      await loadMapData()
      renderMarkers()
    } catch (error) {
      console.error('地点统计刷新失败:', error)
    }
  }
})

onMounted(() => {
  initMap()
})

onBeforeUnmount(() => {
  overUnlock()
  if (mapInstance) {
    mapInstance.destroy()
    mapInstance = null
  }
  markerMap.clear()
  currentInfoWindow = null
  lastActiveEl = null
})
</script>

<template>
  <div class="fs-container" v-loading="mapLoading">
    <div class="fd-map" ref="mapContainer"></div>
    <div class="map-veil"></div>

    <div class="stat-float">
      <div class="stat-item">
        <div class="n">{{ stats.cities }}</div>
        <div class="t">去过的城市</div>
      </div>
      <div class="stat-item">
        <div class="n accent">{{ stats.spots }}</div>
        <div class="t">点亮地点</div>
      </div>
      <div class="stat-item">
        <div class="n sage">{{ stats.photos }}</div>
        <div class="t">足迹照片</div>
      </div>
    </div>

    <div v-if="mapError" class="map-error">
      <p>{{ mapErrorMessage }}</p>
      <el-button type="primary" @click="retryInit">重新加载</el-button>
    </div>

    <div v-if="isUnlock" class="unlock-hint">点击地图任意位置，标记一段共同足迹</div>

    <div class="float-bar" :class="{ 'with-dirs': !isMobile }">
      <template v-if="!isUnlock">
        <button class="fbtn hot" @click="unlockMap">解锁新足迹</button>

        <!-- PC：底部导航补齐所有目录（移动端由 BottomTabBar 承担，这里保持原样） -->
        <template v-if="!isMobile">
          <button
            v-for="dir in navDirs"
            :key="dir.name"
            class="fbtn navBtn"
            type="button"
            @click="goDir(dir.path)"
          >
            <el-icon class="navIcon"><component :is="dir.icon" /></el-icon>
            <span>{{ dir.label }}</span>
          </button>
        </template>
        <template v-else>
          <button class="fbtn" @click="toImgStore">相册</button>
          <button class="fbtn" @click="toTimeRecall">回忆</button>
        </template>

        <button class="fbtn" @click="reportOpen = true">足迹报告</button>
      </template>
      <button v-else class="fbtn hot" @click="overUnlock">完成标记</button>
    </div>

    <PhotoDrawer
      v-model="photoDrawerOpen"
      :scope="photoScope"
      :street-options="photoStreetOptions"
      @go-light="handleGoLight"
    />

    <PointDetailDrawer v-model="pointDrawerOpen" :point="activePoint" />
  </div>

  <el-dialog
    v-model="openUnlockDialog"
    title="解锁新足迹"
    :width="isMobile ? '92%' : '30%'"
    :fullscreen="isMobile"
    class="unlock-dialog"
  >
    <el-form :model="unlockForm" ref="unlockFormRef" :rules="unlockRules" label-width="80px">
      <el-form-item label="地点" prop="address">
        <el-input v-model="unlockForm.address" disabled placeholder="请输入地点" />
      </el-form-item>
      <el-form-item label="地点描述" prop="description">
        <el-input
          v-model="unlockForm.description"
          type="textarea"
          :rows="4"
          maxlength="255"
          show-word-limit
          placeholder="留下一点关于这里的记忆"
        />
      </el-form-item>
      <el-form-item label="可见范围">
        <el-radio-group v-model="unlockForm.visibility">
          <el-radio value="circle">圈子全员</el-radio>
          <el-radio value="self">仅自己</el-radio>
          <el-radio value="custom">指定成员</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="unlockForm.visibility === 'custom'" label="可见成员">
        <el-select
          v-model="unlockForm.visibleUserIds"
          multiple
          filterable
          :loading="memberLoading"
          placeholder="请选择可见成员"
        >
          <el-option
            v-for="member in circleMembers"
            :key="member.userId"
            :label="member.name"
            :value="member.userId"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <div class="dialog-actions">
      <el-button @click="closeUnlockDialog">取消</el-button>
      <el-button type="primary" @click="submitUnlockForm">点亮</el-button>
    </div>
  </el-dialog>

  <FootprintReportDialog v-model="reportOpen" @go-light="unlockMap" />
</template>

<style scoped lang="scss">
.fs-container {
  --paper: #faf6ef;
  --ink: #2b2622;
  --ink-2: #6b6157;
  --ink-3: #a79a8b;
  --line: #e8dfd2;
  --accent: #d96c3f;
  --accent-deep: #b8502a;
  --accent-soft: #fbeae1;
  --sage: #7a9e7e;
  --paper-shadow: 0 2px 6px rgba(43, 38, 34, 0.05), 0 12px 32px rgba(43, 38, 34, 0.07);

  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--paper);
}

.fd-map {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

.map-veil {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background: linear-gradient(rgba(250, 246, 239, 0.2), rgba(250, 246, 239, 0.08));
}

.card-paper {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 16px;
  box-shadow: var(--paper-shadow);
}

.stat-float {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 10;
  display: flex;
  gap: 26px;
  padding: 14px 18px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 16px;
  box-shadow: var(--paper-shadow);
}

.stat-item {
  .n {
    font-family: 'Noto Serif SC', serif;
    font-size: 22px;
    font-weight: 900;
    line-height: 1.2;
    color: var(--ink);

    &.accent {
      color: var(--accent);
    }

    &.sage {
      color: var(--sage);
    }
  }

  .t {
    margin-top: 2px;
    font-size: 11px;
    color: var(--ink-3);
  }
}

.map-error {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 10;
  padding: 20px 24px;
  text-align: center;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 16px;
  box-shadow: var(--paper-shadow);
  transform: translate(-50%, -50%);

  p {
    margin-bottom: 12px;
    font-size: 13px;
    color: var(--ink-2);
  }
}

.unlock-hint {
  position: absolute;
  top: 20px;
  left: 50%;
  z-index: 10;
  padding: 8px 16px;
  font-size: 13px;
  color: var(--accent-deep);
  background: var(--accent-soft);
  border: 1px solid #f0d3c6;
  border-radius: 999px;
  transform: translateX(-50%);
}

.float-bar {
  position: absolute;
  left: 50%;
  bottom: 26px;
  z-index: 10;
  display: flex;
  gap: 6px;
  padding: 8px;
  border-radius: 999px;
  transform: translateX(-50%);

  /* 毛玻璃：半透明底 + 强模糊 + 提饱和，透出下方地图而不糊成一团白 */
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.72) 0%,
    rgba(255, 255, 255, 0.52) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.62);
  box-shadow:
    0 12px 32px rgba(43, 38, 34, 0.18),
    0 2px 6px rgba(43, 38, 34, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    inset 0 -1px 0 rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
}

/* 不支持 backdrop-filter 的浏览器退化为不透明底，保证可读性 */
@supports not (
  (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))
) {
  .float-bar {
    background: rgba(255, 255, 255, 0.96);
  }
}

.fbtn {
  padding: 9px 18px;
  font-family: 'Noto Sans SC', sans-serif;
  font-size: 14px;
  font-weight: 500;
  color: var(--ink-2);
  white-space: nowrap;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 999px;
  transition: 0.18s;

  &:hover {
    color: var(--accent-deep);
    background: var(--accent-soft);
  }

  &.hot {
    color: #fff;
    background: var(--accent);

    &:hover {
      color: #fff;
      background: var(--accent-deep);
    }
  }

  // PC 底部导航项：图标 + 文字，比主按钮更紧凑
  &.navBtn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 9px 12px;
    font-size: 13px;

    .navIcon {
      font-size: 15px;
    }
  }
}

// PC 上目录较多：限制在一屏内，超出横向滚动，不换行撑破地图
.float-bar.with-dirs {
  max-width: calc(100vw - 48px);
  overflow-x: auto;
  overflow-y: hidden;
  flex-wrap: nowrap;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* 地图 Pin（AMap 动态插入，需用 :deep 命中） */
:deep(.map-pin) {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    transform: scale(1.05);
  }

  .dot {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    background: var(--accent);
    border: 2px solid #fff;
    border-radius: 50% 50% 50% 4px;
    box-shadow: 0 6px 14px rgba(184, 80, 42, 0.35);
    transform: rotate(45deg);

    &::after {
      width: 8px;
      height: 8px;
      content: '';
      background: #fff;
      border-radius: 50%;
    }
  }

  .label {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    padding: 2px 10px;
    font-size: 12px;
    color: var(--ink-2);
    white-space: nowrap;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 999px;
    box-shadow: var(--paper-shadow);

    b {
      font-weight: 700;
      color: var(--accent);
    }
  }

  &.city-pin .dot {
    width: 34px;
    height: 34px;
  }

  &.street-pin .dot {
    width: 24px;
    height: 24px;
    background: var(--sage);
    box-shadow: 0 6px 14px rgba(90, 130, 95, 0.35);

    &::after {
      width: 6px;
      height: 6px;
    }
  }

  &.street-pin .label b {
    color: var(--sage);
  }

  &.is-active .dot {
    background: var(--sage);
    box-shadow: 0 6px 14px rgba(90, 130, 95, 0.4);
  }

  &.is-active .label b {
    color: var(--sage);
  }
}

/* 地点信息窗体 */
:deep(.amap-info-content) {
  padding: 14px 16px;
  border-radius: 14px;
}

:deep(.map-info) {
  width: 220px;
  font-family: 'Noto Sans SC', sans-serif;
}

:deep(.map-info-title) {
  padding-right: 14px;
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  font-weight: 700;
  color: #2b2622;
}

:deep(.map-info-desc) {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: #6b6157;
}

:deep(.map-info-meta) {
  margin-top: 8px;
  font-size: 11px;
  color: #a79a8b;
}

:deep(.map-info-actions) {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

:deep(.map-info-btn) {
  flex: 1;
  padding: 6px 0;
  font-size: 12px;
  color: #6b6157;
  cursor: pointer;
  background: #fff;
  border: 1px solid #e8dfd2;
  border-radius: 8px;

  &.primary {
    color: #fff;
    background: #d96c3f;
    border-color: #d96c3f;
  }

  &.danger {
    color: #b8502a;
    border-color: #efd5cb;
  }
}

:deep(.el-overlay) {
  pointer-events: none;
  background-color: rgba(0, 0, 0, 0);
}

:deep(.el-drawer) {
  pointer-events: auto;
}

@include mobile {
  .stat-float {
    top: 10px;
    left: 10px;
    right: 10px;
    gap: 0;
    justify-content: space-between;
    padding: 10px 14px;
    border-radius: 14px;
  }

  .stat-item {
    .n {
      font-size: 18px;
    }

    .t {
      font-size: 10px;
    }
  }

  .unlock-hint {
    top: auto;
    bottom: 92px;
    max-width: calc(100% - 24px);
    font-size: 12px;
    text-align: center;
  }

  .float-bar {
    left: 10px;
    right: 10px;
    bottom: 12px;
    gap: 2px;
    padding: 6px;
    transform: none;
  }

  .fbtn {
    flex: 1;
    padding: 8px 6px;
    font-size: 13px;
  }
}
</style>

<style lang="scss">
.unlock-dialog {
  .el-dialog__title {
    font-family: 'Noto Serif SC', serif;
    font-weight: 700;
  }

  .el-button--primary {
    background: #d96c3f;
    border-color: #d96c3f;
  }
}
</style>
