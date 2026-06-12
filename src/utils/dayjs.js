// utils/dayjs.js
import { getCurrentInstance } from 'vue'

// 获取 $dayjs 实例
export const getDayjs = () => {
  const { proxy } = getCurrentInstance()
  return proxy.$dayjs
}

// 常用方法封装
export const formatDate = (date, format = 'YYYY-MM-DD HH:mm:ss') => {
  const { proxy } = getCurrentInstance()
  return proxy.$dayjs(date).format(format)
}

export const fromNow = (date) => {
  const { proxy } = getCurrentInstance()
  return proxy.$dayjs(date).fromNow()
}
