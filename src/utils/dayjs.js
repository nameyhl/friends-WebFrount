// utils/dayjs.js
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.locale('zh-cn')
dayjs.extend(relativeTime)

// 获取 dayjs 实例
export const getDayjs = () => {
  return dayjs
}

// 常用方法封装
export const formatDate = (date, format = 'YYYY-MM-DD HH:mm:ss') => {
  return dayjs(date).format(format)
}

export const fromNow = (date) => {
  return dayjs(date).fromNow()
}
