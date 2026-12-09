<template>
  <div class="app-shell">
    <aside class="app-side">
      <h1 class="app-title">脚本拦截看板</h1>
      <nav class="nav-list">
        <RouterLink v-for="item in navItems" :key="item.path" :to="item.path" class="nav-item">
          {{ item.label }}
        </RouterLink>
      </nav>
    </aside>
    <main class="app-main">
      <header class="app-head">
        <span class="head-desc">登记跨域脚本拦截规则，核对启用前后的请求过滤及安全风险处置。</span>
      </header>
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { RouterLink } from '@/router'
import { MODULE_LABELS } from '@/data/labels'

const navItems = [
  { label: '运营概览', path: '/' },
  ...Object.entries(MODULE_LABELS).map(([key, label]) => ({ label, path: `/${key}` })),
]
</script>
