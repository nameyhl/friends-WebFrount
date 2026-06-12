// plugins/dayjs.js
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import duration from 'dayjs/plugin/duration'
import 'dayjs/locale/zh-cn' // 中文语言包

// 扩展插件
dayjs.extend(relativeTime)
dayjs.extend(duration)

// 设置中文
dayjs.locale('zh-cn')

export default dayjs
