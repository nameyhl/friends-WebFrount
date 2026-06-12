import axios from 'axios'
import stores from '@/stores/index.js'

const { userStore } = stores

const service = axios.create({
  baseURL: '/api',
  timeout: 5000,
})

// 请求拦截器
service.interceptors.request.use(
  (config) => {
    const token = userStore.user?.token

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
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
    let errorData = error.response.data
    if (errorData.code === 401) {
      userStore.logout()
    }

    return Promise.reject(errorData)
  },
)

export default service
