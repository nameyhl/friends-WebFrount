import axios from 'axios'
import stores from '@/stores/index.js'
import router from '@/router/index.js'

const getUserStore = () => {
  return stores.useUserStore()
}
const getCircleStore = () => {
  return stores.useCircleStore()
}

const service = axios.create({
  baseURL: '/api',
  timeout: 5000,
})

// 请求拦截器
service.interceptors.request.use(
  (config) => {
    const userStore = getUserStore()
    const circleStore = getCircleStore()
    const token = userStore.user?.token

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    // 将当前选中的圈子ID放入请求头，后端通过 x-circle-id 获取
    const circleId = circleStore.checkedCircle?.circleId
    if (circleId) {
      config.headers['x-circle-id'] = circleId
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

// 响应拦截器
service.interceptors.response.use(
  (response) => {
    let data = response.data
    return data
  },
  (error) => {
    let errorData = error.response?.data || {}
    if (errorData.code === 401) {
      const userStore = getUserStore()
      const circleStore = getCircleStore()
      circleStore.clear()
      userStore.logout()
      router.push('/login')
    }
    return Promise.reject(errorData)
  },
)

export default service

// 批量导出分类api
import aiApi from './aiApi.js'
import bindApi from './bindApi.js'
import circleApi from './circle.js'
import circleMapApi from './circleMap.js'
import fileApi from './file.js'
import storeApi from './store.js'
import userApi from './userApi.js'
import activityApi from './activity.js'

export { aiApi, bindApi, circleApi, circleMapApi, userApi, fileApi, storeApi, activityApi }
