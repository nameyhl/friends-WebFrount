<script setup>
import { ref, watch, onBeforeUnmount, nextTick } from 'vue'
import circleMapApi from '@/api/circleMap'

const props = defineProps({
  lngLat: {
    type: String,
    default: '',
  },
  locationName: {
    type: String,
    default: '',
  },
  currentLngLat: {
    type: String,
    default: '',
  },
  readonly: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['select'])

const mapContainer = ref(null)
let mapInstance = null
let currentMarker = null

const parseLngLat = (str) => {
  if (!str) return null
  const parts = str.split(',').map((v) => Number(v.trim()))
  if (parts.length !== 2 || parts.some((n) => Number.isNaN(n))) return null
  return parts
}

const loadAmap = () => {
  return new Promise((resolve, reject) => {
    const key = import.meta.env.VITE_AMAP_JS_KEY
    if (!key) {
      reject(new Error('未配置 VITE_AMAP_JS_KEY'))
      return
    }
    if (window.AMap) {
      resolve(window.AMap)
      return
    }
    const script = document.createElement('script')
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}`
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

const initMap = async () => {
  try {
    await loadAmap()
    if (!mapContainer.value) return
    let center = [116.397428, 39.90923]
    let zoom = 13
    const current = parseLngLat(props.currentLngLat) || parseLngLat(props.lngLat)
    if (current) {
      center = current
      zoom = 15
    }
    mapInstance = new window.AMap.Map(mapContainer.value, {
      zoom,
      center,
      viewMode: '2D',
      mapStyle: 'amap://styles/macaron',
    })

    if (!props.readonly) {
      mapInstance.on('click', handleMapClick)
    }

    applyMarker(props.lngLat, props.locationName)
  } catch (error) {
    console.error('活动地图初始化失败:', error)
  }
}

const applyMarker = (lngLatStr, name) => {
  if (!mapInstance) return
  if (currentMarker) {
    mapInstance.remove(currentMarker)
    currentMarker = null
  }
  const lngLat = parseLngLat(lngLatStr)
  if (!lngLat) return
  currentMarker = new window.AMap.Marker({
    position: lngLat,
    title: name || '',
    anchor: 'bottom-center',
  })
  mapInstance.add(currentMarker)
  mapInstance.setZoomAndCenter(17, lngLat)
}

const handleMapClick = async (e) => {
  const lng = e.lnglat.lng
  const lat = e.lnglat.lat
  const lngLatStr = lng + ',' + lat

  applyMarker(lngLatStr, '加载中...')

  try {
    const res = await circleMapApi.reverseGeocode(lngLatStr)
    const name = res.data?.regeocode?.formatted_address || `${lng.toFixed(6)},${lat.toFixed(6)}`
    applyMarker(lngLatStr, name)
    emit('select', { name, location: lngLatStr })
  } catch (error) {
    console.error('逆地理编码失败:', error)
    applyMarker(lngLatStr, `${lng.toFixed(6)},${lat.toFixed(6)}`)
    emit('select', { name: `${lng.toFixed(6)},${lat.toFixed(6)}`, location: lngLatStr })
  }
}

watch(
  () => [props.lngLat, props.locationName],
  ([lngLat, name]) => {
    if (mapInstance) {
      applyMarker(lngLat, name)
    }
  },
)

watch(
  () => props.currentLngLat,
  (val) => {
    if (!mapInstance || !val) return
    if (props.lngLat) return
    const lngLat = parseLngLat(val)
    if (lngLat) {
      mapInstance.setZoomAndCenter(15, lngLat)
    }
  },
)

const ensureMapReady = async () => {
  await nextTick()
  if (!mapInstance && mapContainer.value) {
    await initMap()
  } else if (mapInstance) {
    mapInstance.resize?.()
  }
}

const resetToCurrent = () => {
  if (!mapInstance) return
  if (currentMarker) {
    mapInstance.remove(currentMarker)
    currentMarker = null
  }
  const lngLat = parseLngLat(props.currentLngLat)
  if (lngLat) {
    mapInstance.setZoomAndCenter(15, lngLat)
  }
}

defineExpose({ ensureMapReady, resetToCurrent })

onBeforeUnmount(() => {
  if (mapInstance) {
    if (!props.readonly) {
      mapInstance.off('click', handleMapClick)
    }
    mapInstance.destroy()
    mapInstance = null
  }
  currentMarker = null
})
</script>

<template>
  <div class="activity-map-wrapper">
    <div class="activity-map" ref="mapContainer"></div>
  </div>
</template>

<style scoped lang="scss">
.activity-map-wrapper {
  width: 100%;
  height: 100%;
  min-height: 460px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  overflow: hidden;
  box-sizing: border-box;
}
.activity-map {
  width: 100%;
  height: 100%;
  min-height: 460px;
}
</style>
