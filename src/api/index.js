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

// 圈子失效（40300/40401）静默刷新：只允许触发一次，防止连环 403 造成跳转循环
let refreshing = false
const refreshCircleAfterForbidden = async () => {
  if (refreshing) return
  refreshing = true
  const userStore = getUserStore()
  const circleStore = getCircleStore()
  try {
    circleStore.clear()
    const userId = userStore.user?.id
    const token = userStore.user?.token
    if (!userId) {
      router.push('/login')
      return
    }
    const res = await axios.get(`/api/circle/getCircle/${userId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    const list = res.data?.data || []
    if (!list.length) {
      router.push('/noCircle')
      return
    }
    circleStore.circleList = list
    circleStore.setCheckedCircle(list[0])
    router.push('/friendsMap')
  } catch (error) {
    router.push('/noCircle')
  } finally {
    refreshing = false
  }
}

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
    // 记录发请求时所属圈子，响应回来时用于丢弃切圈前的旧响应
    config.meta = { ...(config.meta || {}), circleId: circleId || null }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

// 响应拦截器
service.interceptors.response.use(
  (response) => {
    // 切圈瞬间的在途响应：所属圈子已变化，直接丢弃，不渲染进新圈页面
    const sentCircleId = response.config?.meta?.circleId
    const currentCircleId = getCircleStore().checkedCircle?.circleId
    if (sentCircleId && sentCircleId !== currentCircleId) {
      return new Promise(() => {})
    }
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
    // 被移出圈子 / 圈子被删除：清空本地状态并静默回到圈子列表，不弹错误
    if (errorData.code === 40300 || errorData.code === 40401) {
      refreshCircleAfterForbidden()
      return new Promise(() => {})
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
import notificationApi from './notification.js'
import searchApi from './search.js'

export {
  aiApi,
  bindApi,
  circleApi,
  circleMapApi,
  userApi,
  fileApi,
  storeApi,
  activityApi,
  notificationApi,
  searchApi,
}
