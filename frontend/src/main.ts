import { createApp } from 'vue'

import App from './App.vue'
import { router } from './router'
import './styles/global.css'

const app = createApp(App)
app.use(router)
app.mount('#app')

// 注册离线缓存：断网重开工作台与交班入口时走本机缓存，不阻塞首屏。
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
