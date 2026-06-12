<script setup>
import { onMounted, ref } from 'vue'
import axios from 'axios'
import circleMapApi from '@/api/circleMap'
import stores from '@/stores/index.js'
import { ElMessage } from 'element-plus'

const { userStore } = stores

const getCircleMap = async () => {
  const res = await circleMapApi.getCircleMap()
  console.log(res)
}

getCircleMap()

const mapContainer = ref(null)
let mapInstance = null

// 示例好友数据 - 各省份省会坐标
const friendsData = [
  { name: '北京好友', province: '北京市', position: [116.407394, 39.904211], count: 3 },
  { name: '上海好友', province: '上海市', position: [121.473701, 31.230416], count: 5 },
  { name: '广州好友', province: '广东省', position: [113.264385, 23.129163], count: 2 },
  { name: '深圳好友', province: '广东省', position: [114.057868, 22.543099], count: 4 },
  { name: '杭州好友', province: '浙江省', position: [120.155067, 30.274084], count: 6 },
  { name: '成都好友', province: '四川省', position: [104.065735, 30.572261], count: 2 },
  { name: '武汉好友', province: '湖北省', position: [114.305393, 30.593354], count: 1 },
  { name: '西安好友', province: '陕西省', position: [108.940175, 34.341568], count: 3 },
]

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
      center: [105.397428, 38.04623], // 中国中心
      viewMode: '3D',
    })

    // 添加标记
    addMarkers()
  } catch (error) {
    console.error('地图初始化失败:', error)
  }
}

// 添加省份标记
const addMarkers = () => {
  // 按省份聚合数据
  const provinceMap = new Map()

  friendsData.forEach((friend) => {
    if (provinceMap.has(friend.province)) {
      provinceMap.get(friend.province).count += friend.count
    } else {
      provinceMap.set(friend.province, {
        name: friend.province,
        position: friend.position,
        count: friend.count,
      })
    }
  })

  provinceMap.forEach((data) => {
    const marker = new window.AMap.Marker({
      position: data.position,
      title: `${data.name}: ${data.count} 位好友`,
      content: createMarkerContent(data.count),
    })

    const infoWindow = new window.AMap.InfoWindow({
      content: `<div style="padding:10px;">${data.name}<br/>好友数量: ${data.count}</div>`,
      offset: new window.AMap.Pixel(0, -30),
    })

    marker.on('click', () => {
      infoWindow.open(mapInstance, data.position)
    })

    mapInstance.add(marker)
  })
}

import { useRouter } from 'vue-router'

const router = useRouter()

// 跳转相相册
const toImgStore = () => {
  router.push({ name: 'imgStore' })
}

// 创建自定义标记内容
const createMarkerContent = (count) => {
  return `<div style="
    background: #1890ff;
    color: #fff;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
    white-space: nowrap;
    transform: translate(-50%, -50%);
    z-index: 9999;
  ">${count}</div>`
}

onMounted(() => {
  initMap()
})

const isUnlock = ref(false)
let clickHandler = null

const unlockMap = () => {
  isUnlock.value = true
  // 点击地图，创建新的标记
  clickHandler = async (e) => {
    const marker = new window.AMap.Marker({
      position: e.lnglat,
      title: '新标记',
      content: createMarkerContent(0),
    })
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
          latitude: e.lnglat.lat,
          longitude: e.lnglat.lng,
          address: address,
          creator: userStore.user?.id,
        }
        circleMapApi
          .createCircleMap(params)
          .then((res) => {
            console.log(res)
            mapInstance.add(marker)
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

// 搜索定位功能
</script>
<template>
  <div class="fs-container">
    <div class="fd-map" ref="mapContainer">
      <div class="topBtnBox">
        <div class="topBtn" v-if="!isUnlock" @click="toImgStore">相册</div>
        <div class="topBtn" v-if="!isUnlock" @click="unlockMap">解锁地图</div>
        <div class="topBtn" v-if="isUnlock" @click="overUnlock">解锁完成</div>
      </div>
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
