import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import dayjs from './plugin/dayjs.js'

import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'highlight.js/styles/github-dark.css'
import './assets/styles/global.scss'

import App from './App.vue'
import router from './router'
import { initBreakpoint } from './composables/useBreakpoint'

// 全局只初始化一次断点监听，供所有页面共享
initBreakpoint()

// 高德 JS API 安全密钥必须在 SDK 加载前注入；
// 放在页面组件内会因 SDK 已加载的短路逻辑而静默失效
window._AMapSecurityConfig = {
  securityJsCode: import.meta.env.VITE_AMAP_SECURITY_CODE || '',
}

const app = createApp(App)

app.config.globalProperties.$dayjs = dayjs

// 全局指令
app.directive('format-time', {
  mounted(el, binding) {
    const time = dayjs(binding.value).format('YYYY-MM-DD HH:mm:ss')
    el.textContent = time
  },
})

app.use(ElementPlus, {
  locale: zhCn,
})
app.use(createPinia().use(piniaPluginPersistedstate))
app.use(router)

app.mount('#app')
