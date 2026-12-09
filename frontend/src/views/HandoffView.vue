<template>
  <section class="page handoff-page" data-module="storage" data-testid="handoff-page">
    <header class="page-head">
      <div>
        <h2>存储审计 · 断网交班</h2>
        <p class="page-desc">
          离线重开后在此复核每一轮查询结果。接班人不改筛选词、不重新查询，也不手动选轮次：
          点一次「按交班轮次导出」即取最近一轮已核对清单办理。
        </p>
      </div>
      <div class="page-actions">
        <RouterLink class="btn ghost" to="/storage">返回存储审计</RouterLink>
      </div>
    </header>

    <p v-if="offline" class="round-banner" data-testid="offline-banner">当前处于断网状态，页面与核对留痕均来自本机缓存，可继续交班。</p>

    <HandoffPanel v-if="roundGroups.length" :groups="roundGroups" />

    <section v-else class="handoff-panel empty-panel" data-testid="handoff-empty">
      <h3>没有可核对的交班资料</h3>
      <p class="empty-state">
        本浏览器没有留下任何存储审计查询核对结果。缺少资料不能交成零条清单：
        请在联网时打开存储审计并执行查询，完成核对后再交班。
      </p>
    </section>

    <section v-if="latestRound" class="handoff-deliver" data-testid="handoff-deliver">
      <h3>本次交付依据</h3>
      <p class="deliver-basis" data-testid="deliver-basis">
        依据「{{ describeFilters(latestRound.filters) }}」条件第 {{ latestRound.round }} 轮核对
        （{{ formatTime(latestRound.checkedAt) }}），清单 {{ latestRound.total }} 条；
        导出的 CSV 与该轮快照完全一致，不重新查询、不改筛选词。
      </p>
      <button class="btn primary" data-testid="handoff-export" type="button" @click="deliver">
        按交班轮次导出（一次）
      </button>
    </section>

    <section class="handoff-panel" data-testid="reconcile-panel">
      <h3>恢复网络后办理（用首次下载的 CSV）</h3>
      <p class="panel-tip">只对清单里的原编号执行「审计存储」；零条清单不会改动任何草稿。</p>
      <label class="create-field">
        <span>首次下载的交班 CSV</span>
        <input data-testid="csv-input" type="file" accept=".csv,text/csv" @change="onFile" />
      </label>
      <button class="btn" data-testid="csv-process" type="button" :disabled="!selectedFile" @click="processCsv">
        按清单办理审计存储
      </button>
      <p v-if="processMessage" class="round-banner" data-testid="process-message">{{ processMessage }}</p>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from '@/router'

import { moduleMeta, downloadText, exportRound, processHandoffCsv } from '@/api/local-service'
import { groupQueryRounds } from '@/data/query-rounds'
import type { ModuleMeta, QueryRound, QueryRoundGroup } from '@/data/types'
import HandoffPanel from './HandoffPanel.vue'

const meta = ref<ModuleMeta | null>(null)
const roundGroups = ref<QueryRoundGroup[]>([])
const offline = ref(false)
const selectedFile = ref<File | null>(null)
const processMessage = ref('')

// 接班人不手动选轮次：始终依据最近一次完成的核对（无论 0 条还是有记录）。
const latestRound = computed<QueryRound | null>(() => {
  const all = roundGroups.value.flatMap((group) => group.rounds)
  if (!all.length) return null
  return [...all].sort((a, b) => b.checkedAt.localeCompare(a.checkedAt))[0]
})

function describeFilters(values: Record<string, string>): string {
  const pairs = Object.entries(values)
  if (!pairs.length) return '（无条件）'
  return pairs.map(([field, value]) => `${field}=${value}`).join('，')
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}

function deliver() {
  if (!meta.value || !latestRound.value) return
  const file = exportRound(meta.value, latestRound.value)
  downloadText(file.filename, file.content)
}

function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  selectedFile.value = input.files?.[0] ?? null
  processMessage.value = ''
}

async function processCsv() {
  if (!selectedFile.value) return
  const content = await selectedFile.value.text()
  const result = await processHandoffCsv('storage', content)
  processMessage.value = result.message
}

function syncOffline() {
  offline.value = typeof navigator !== 'undefined' && navigator.onLine === false
}

onMounted(async () => {
  meta.value = await moduleMeta('storage')
  roundGroups.value = groupQueryRounds('storage')
  syncOffline()
  window.addEventListener('online', syncOffline)
  window.addEventListener('offline', syncOffline)
})

onUnmounted(() => {
  window.removeEventListener('online', syncOffline)
  window.removeEventListener('offline', syncOffline)
})
</script>
