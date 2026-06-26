<script setup>
import { onMounted, ref } from 'vue'
import axios from 'axios'
import circleMapApi from '@/api/circleMap'
import stores from '@/stores/index.js'
import { ElMessage } from 'element-plus'
import { watch } from 'vue'

const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()

const getCircleMap = async () => {
  const res = await circleMapApi.getCircleMap(circleStore.checkedCircle.circleId)
  return res
}

const mapContainer = ref(null)
let mapInstance = null
let markerMap = new Map()
let lightMarkerMap = new Map()

// 加载高德地图 JS API
const loadAmap = () => {
  return new Promise((resolve, reject) => {
    if (window.AMap) {
      resolve(window.AMap)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://webapi.amap.com/maps?v=2.0&key=3db40611c8d97e6665c430ba16a4aa5c'
    script.onload = () => resolve(window.AMap)
    script.onerror = () => reject(new Error('高德地图加载失败'))
    document.head.appendChild(script)
  })
}

// 初始化地图
const initMap = async () => {
  try {
    await loadAmap()

    mapInstance = new window.AMap.Map(mapContainer.value, {
      zoom: 5,
      center: [105.397428, 38.04623],
      viewMode: '3D',
      mapStyle: 'amap://styles/macaron',
    })

    // ✅ 添加地图点击事件 - 点击空白处关闭所有信息窗体
    mapInstance.on('click', function () {
      mapInstance.clearInfoWindow()
    })

    // 添加标记
    addMarkers()
  } catch (error) {
    console.error('地图初始化失败:', error)
  }
}

// 添加省份标记
const addMarkers = () => {
  getCircleMap().then((res) => {
    let circleMap = res.data

    // 初始化数据避免重复
    const circleMarkerMap = new Map()
    circleMap.forEach((item) => {
      circleMarkerMap.set(item.id, { ...item })
    })

    circleMarkerMap.forEach((data) => {
      const marker = createMarkerContent(data)

      markerMap.set(marker.getExtData().id, marker)

      mapInstance.add(marker)
    })

    // 自动调整地图视野以显示所有 marker
    mapInstance.setFitView()
  })
}

import { useRouter } from 'vue-router'
import darkMarker from '@/assets/imgs/darkMarker.png'
import lightMarker from '@/assets/imgs/lightMarker.png'

const router = useRouter()

// 跳转相相册
const toImgStore = () => {
  router.push({ name: 'imgStore' })
}

// 创建自定义标记内容
const createMarkerContent = (data) => {
  let position = [data.longitude, data.latitude]
  const marker = new window.AMap.Marker({
    extData: data,
    position: position,
    title: `${data.address}`,
    content: `<img src="${darkMarker}" alt="marker" class="darkMarker markerImg" />`,
  })
  const infoWindow = createInfoWindow(data)

  marker.on('click', (e) => {
    clickMarker(e.target.getExtData())
    infoWindow.open(mapInstance, position)
  })

  infoWindow.on('close', () => {
    closeInfoWindow()
  })
  return marker
}

const closeInfoWindow = () => {
  if (lightMarkerMap.size > 0) {
    lightMarkerMap.forEach((item) => {
      mapInstance.remove(item)
      const newMarekr = createMarkerContent(item.getExtData())
      mapInstance.add(newMarekr)
      markerMap.set(newMarekr.getExtData().id, newMarekr)
    })

    lightMarkerMap.clear()
  }
}

const createLightMarker = (data) => {
  let position = [data.longitude, data.latitude]
  const marker = new window.AMap.Marker({
    extData: data,
    position: position,
    title: `${data.address}`,
    content: `<img src="${lightMarker}" alt="marker" class="lightMarker markerImg" />`,
  })

  marker.on('click', () => {
    console.log(123)
  })
  return marker
}

const createInfoWindow = (data) => {
  return new window.AMap.InfoWindow({
    content: `<div style="padding:10px;" class="mapInfoWindow">
                  <div>${data.address}</div>
                  <button class="mapDeleteBtn" onclick="deleteCircleMap(${data.id})">删除</button>
              </div>`,
    offset: new window.AMap.Pixel(0, -20),
  })
}

const clickMarker = (data) => {
  if (lightMarkerMap.has(data.id)) {
    return
  }
  // 如果存在除了当前存在的marker
  if (lightMarkerMap.size > 0) {
    lightMarkerMap.forEach((item) => {
      mapInstance.remove(item)
      let marker = createMarkerContent(item.getExtData())
      mapInstance.add(marker)
      lightMarkerMap.delete(item.getExtData().id)
    })
  }
  // 修改点击的marker的背景图
  // 1、找到marker
  let marker = markerMap.get(data.id)
  // 2、删除原来的marker
  mapInstance.remove(marker)
  // 创建新的marker
  let newMarker = createLightMarker(data)
  // 3、添加新的marker
  mapInstance.add(newMarker)
  // 4、更新markerMap
  markerMap.set(data.id, newMarker)
  // 5、更新lightMarkerMap
  lightMarkerMap.set(data.id, newMarker)
}

onMounted(() => {
  initMap()
  window.deleteCircleMap = deleteCircleMap
})

const isUnlock = ref(false)
let clickHandler = null

const unlockMap = () => {
  isUnlock.value = true
  // 点击地图，创建新的标记
  clickHandler = async (e) => {
    let lnglat = [e.lnglat.lng, e.lnglat.lat]

    // 获取点击位置的省份信息
    await axios
      .get('/map/geocode/regeo', {
        params: {
          location: lnglat.join(','),
          key: '1d22e7c706e1d3add607182da25530a1',
          extensions: 'base',
        },
      })
      .then((res) => {
        let cityInfo = res.data.regeocode.addressComponent
        let province = cityInfo.province || ''
        let city = cityInfo.city.length > 0 ? cityInfo.city : ''
        let address = province + city
        let params = {
          circleId: circleStore.checkedCircle?.circleId,
          latitude: e.lnglat.lat,
          longitude: e.lnglat.lng,
          address: address,
          creator: userStore.user?.id,
        }
        circleMapApi
          .createCircleMap(params)
          .then((res) => {
            const marker = createMarkerContent(res.data)
            mapInstance.add(marker)
            markerMap.set(marker.getExtData().id, marker)
          })
          .catch((err) => {
            ElMessage.error(err.message)
            console.log(err)
          })
      })
  }

  mapInstance.on('click', clickHandler)
}

const overUnlock = () => {
  isUnlock.value = false
  // 停止点击事件 - 使用相同的回调函数引用
  if (clickHandler) {
    mapInstance.off('click', clickHandler)
    clickHandler = null
  }
}

// 删除点亮的地点
const deleteCircleMap = async (id) => {
  let idString = id.toString()
  await circleMapApi.deleteCircleMap(id)
  // 删除mapInstance中的marker
  mapInstance.remove(markerMap.get(idString))
  // 删除markerMap中的marker
  markerMap.delete(idString)
  // 删除lightMarkerMap中的marker
  lightMarkerMap.delete(idString)
  // 关闭 infoWindow
  mapInstance.clearInfoWindow()
}

watch(
  () => circleStore.checkedCircle,
  (newVal) => {
    if (newVal) {
      // 清空地图
      if (mapInstance) {
        mapInstance.clearMap()
      }
      markerMap.clear()
      lightMarkerMap.clear()
      initMap()
    }
  },
)
</script>
<template>
  <div class="fs-container">
    <div class="fd-map" ref="mapContainer"></div>
    <div class="topBtnBox">
      <div class="topBtn" v-if="!isUnlock" @click="toImgStore">相册</div>
      <div class="topBtn" v-if="!isUnlock" @click="unlockMap">解锁地图</div>
      <div class="topBtn" v-if="isUnlock" @click="overUnlock">解锁完成</div>
    </div>
  </div>
</template>
<style scoped lang="scss">
.fs-container {
  width: 100%;
  height: 100%;
  position: relative;
}

.fd-map {
  width: 100%;
  height: 100%;
}

.topBtnBox {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  display: flex;
  gap: 10px;
  pointer-events: auto;
}

.topBtn {
  padding: 8px 16px;
  color: #000;
  border-radius: 4px;
  border: 1px solid #1890ff;
  cursor: pointer;

  &:hover {
    background: #1890ff;
    color: #fff;
  }
}
</style>
