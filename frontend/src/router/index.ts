// 轻量路由：只保留看板用到的 history 导航、RouterLink 与 RouterView。
// 替代 vue-router 以控制首屏脚本体积，路由级懒加载行为保持不变。
import { defineComponent, h, ref, watchEffect, type Plugin } from 'vue'

export type Route = { path: string; fullPath: string }

function parseLocation(): Route {
  return { path: window.location.pathname, fullPath: window.location.pathname + window.location.search }
}

const current = ref<Route>(parseLocation())

window.addEventListener('popstate', () => {
  current.value = parseLocation()
})

export function navigate(path: string): void {
  if (path === current.value.path) return
  window.history.pushState({}, '', path)
  current.value = parseLocation()
}

type Match = { loader: () => Promise<{ default: unknown }>; props: Record<string, string> }

function matchRoute(path: string): Match {
  if (path === '/') {
    return { loader: () => import('@/views/Overview.vue'), props: {} }
  }
  if (path === '/handoff/storage') {
    return {
      loader: () => import('@/views/WorkbenchView.vue').then((mod) => ({ default: mod.HandoffRoute })),
      props: {},
    }
  }
  const moduleKey = path.slice(1).split('/')[0]
  return { loader: () => import('@/views/WorkbenchView.vue'), props: { moduleKey } }
}

export const RouterLink = defineComponent({
  name: 'RouterLink',
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () =>
      h(
        'a',
        {
          href: props.to,
          class: { 'router-link-active': current.value.path === props.to },
          onClick(event: MouseEvent) {
            event.preventDefault()
            navigate(props.to)
          },
        },
        slots.default?.(),
      )
  },
})

export const RouterView = defineComponent({
  name: 'RouterView',
  setup() {
    const component = ref<{ default: unknown } | null>(null)
    let props: Record<string, string> = {}
    watchEffect(async () => {
      const match = matchRoute(current.value.path)
      props = match.props
      component.value = await match.loader()
    })
    return () =>
      component.value
        ? h(component.value.default as never, { key: current.value.fullPath, ...props })
        : h('p', { class: 'page' }, '加载中…')
  },
})

export const router: Plugin = {
  install(app) {
    app.component('RouterLink', RouterLink)
    app.component('RouterView', RouterView)
  },
}
