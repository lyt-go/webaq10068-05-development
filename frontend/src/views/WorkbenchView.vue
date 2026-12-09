<template>
  <section v-if="meta" class="page" :data-module="meta.key">
    <header class="page-head">
      <div>
        <h2>{{ meta.name }}</h2>
        <p class="page-desc">{{ meta.desc }}</p>
      </div>
      <div class="page-actions">
        <button class="btn primary" data-testid="open-create" type="button" @click="openCreate">
          登记{{ meta.entity }}
        </button>
        <button class="btn" data-testid="export" type="button" @click="exportRows">
          导出{{ meta.name }}清单
        </button>
        <RouterLink
          v-if="meta.key === 'storage'"
          class="btn"
          data-testid="handoff-entry"
          to="/handoff/storage"
        >
          断网交班
        </RouterLink>
      </div>
    </header>

    <div class="stat-row">
      <article v-for="item in stats" :key="item.label" class="stat-card">
        <span class="stat-label">{{ item.label }}</span>
        <strong class="stat-value">{{ item.value }}</strong>
      </article>
    </div>

    <p class="status-legend">
      <span v-for="item in statusSummary" :key="item.status" class="legend-item">
        {{ item.status }}：{{ item.count }}
      </span>
    </p>

    <form class="filter-bar" @submit.prevent="reload">
      <label v-for="field in filterFields" :key="field" class="filter-item">
        <span>{{ field }}</span>
        <input v-model="filters[field]" :data-testid="`filter-${field}`" :placeholder="`按${field}检索`" />
      </label>
      <button class="btn" data-testid="query" type="submit">查询</button>
      <button class="btn ghost" data-testid="reset" type="button" @click="resetFilters">重置条件</button>
    </form>

    <p v-if="lastRound" class="round-banner" data-testid="last-round">
      本次为同条件第 {{ lastRound.round }} 轮核对，核对到 {{ lastRound.total }} 条，已留痕可用于断网交班。
    </p>

    <div class="table-scroll"><table class="data-table">
      <thead>
        <tr>
          <th v-for="column in meta.fields" :key="column">{{ column }}</th>
          <th>当前状态</th>
          <th>可执行动作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="String(row.id)" :data-testid="`row-${row.id}`" :data-status="String(row.status)">
          <td v-for="column in meta.fields" :key="column">{{ row[column] ?? '—' }}</td>
          <td>{{ row.status }}</td>
          <td class="row-actions">
            <button
              v-for="action in meta.actions"
              :key="action"
              class="link"
              type="button"
              :data-testid="`action-${row.id}-${action}`"
              @click="runAction(action, row)"
            >
              {{ action }}
            </button>
          </td>
        </tr>
        <tr v-if="!rows.length">
          <td :colspan="meta.fields.length + 2" class="empty-state">
            暂无{{ meta.name }}数据，可先登记{{ meta.entity }}
          </td>
        </tr>
      </tbody>
    </table></div>

    <HandoffPanel
      v-if="meta.key === 'storage'"
      :groups="roundGroups"
      show-export
      @export-round="exportRoundRow"
    />

    <div v-if="showCreate" class="modal-backdrop" data-testid="create-modal">
      <form class="modal" @submit.prevent="submitCreate">
        <h3>登记{{ meta.entity }}</h3>
        <label v-for="field in meta.fields" :key="field" class="create-field">
          <span>{{ field }}</span>
          <input v-model="createValues[field]" :data-testid="`create-${field}`" :required="meta.fields.slice(0, 3).includes(field)" />
        </label>
        <div class="page-actions">
          <button class="btn" type="button" @click="showCreate = false">取消</button>
          <button class="btn primary" data-testid="submit-create" type="submit" :disabled="creating">
            {{ creating ? '提交中…' : '确认登记' }}
          </button>
        </div>
      </form>
    </div>

    <footer class="page-foot">
      <span>共 {{ total }} 条{{ meta.name }}记录</span>
      <span v-if="errorMessage" class="error-text">{{ errorMessage }}</span>
    </footer>
  </section>
  <p v-else class="page" data-testid="page-loading">正在打开{{ moduleKey }}工作台…</p>
</template>

<script lang="ts">
// 断网交班路由复用本视图所在的代码块：离线重开 /handoff/storage 时无需额外请求。
export { default as HandoffRoute } from './HandoffView.vue'
</script>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from '@/router'

import {
  createEntry,
  downloadEntries,
  downloadText,
  exportRound as buildRoundFile,
  listEntries,
  moduleMeta,
  queryEntries,
  runAction as applyAction,
} from '@/api/local-service'
import { groupQueryRounds } from '@/data/query-rounds'
import type { EntryRow, ModuleMeta, QueryRound, QueryRoundGroup } from '@/data/types'
import HandoffPanel from './HandoffPanel.vue'

const props = defineProps<{ moduleKey: string }>()
const meta = ref<ModuleMeta | null>(null)
const rows = ref<EntryRow[]>([])
const total = ref(0)
const errorMessage = ref('')
const filters = ref<Record<string, string>>({})
const filterFields = computed(() => meta.value?.fields.slice(0, 3) ?? [])
const showCreate = ref(false)
const creating = ref(false)
const createValues = ref<Record<string, string>>({})
const lastRound = ref<QueryRound | null>(null)
const roundGroups = ref<QueryRoundGroup[]>([])

const stats = computed(() => {
  const current = meta.value
  if (!current) return []
  return [
    { label: current.metrics[0], value: total.value },
    { label: current.metrics[1], value: rows.value.filter((row) => row.status === current.statuses[1]).length },
    {
      label: current.metrics[2],
      value: rows.value.filter((row) => row.status === (current.statuses.includes('已确认') ? '已确认' : current.statuses[current.statuses.length - 1])).length,
    },
  ]
})
const statusSummary = computed(() => {
  const current = meta.value
  if (!current) return []
  return current.statuses.map((status) => ({
    status,
    count: rows.value.filter((row) => String(row.status) === status).length,
  }))
})

function refreshRounds() {
  if (meta.value?.key === 'storage') {
    roundGroups.value = groupQueryRounds('storage')
  }
}

function resetFilters() {
  filters.value = {}
  void silentReload()
}

async function exportRows() {
  if (!meta.value) return
  errorMessage.value = ''
  try {
    await downloadEntries(meta.value.key, filters.value)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '导出失败'
  }
}

function exportRoundRow(round: QueryRound) {
  if (!meta.value) return
  const file = buildRoundFile(meta.value, round)
  downloadText(file.filename, file.content)
}

function openCreate() {
  if (!meta.value) return
  createValues.value = Object.fromEntries(meta.value.fields.map((field) => [field, '']))
  errorMessage.value = ''
  showCreate.value = true
}

async function submitCreate() {
  if (!meta.value) return
  creating.value = true
  errorMessage.value = ''
  try {
    const result = await createEntry(meta.value.key, createValues.value)
    if (!result.ok) throw new Error(result.message)
    showCreate.value = false
    await silentReload()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '登记失败'
  } finally {
    creating.value = false
  }
}

async function runAction(action: string, row: EntryRow) {
  if (!meta.value) return
  errorMessage.value = ''
  try {
    const result = await applyAction(meta.value.key, Number(row.id), action)
    if (!result.ok) throw new Error(result.message)
    await silentReload()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '操作失败'
  }
}

let requestNumber = 0
async function applyPage(payload: { items: EntryRow[]; total: number }, round: QueryRound | null) {
  rows.value = payload.items
  total.value = payload.total
  lastRound.value = round
  refreshRounds()
}

// 静默刷新：登记、动作后的列表刷新不留核对痕迹，只有「查询」按钮才留痕。
async function silentReload() {
  if (!meta.value) return
  const current = ++requestNumber
  errorMessage.value = ''
  try {
    const payload = await listEntries(meta.value.key, filters.value)
    if (current !== requestNumber) return
    await applyPage(payload, lastRound.value)
  } catch (error) {
    if (current === requestNumber) errorMessage.value = error instanceof Error ? error.message : '业务列表读取失败'
  }
}

// 查询按钮：取数并把本次核对结果留痕，交班复核就依据这些留痕轮次。
async function reload() {
  if (!meta.value) return
  const current = ++requestNumber
  errorMessage.value = ''
  try {
    const { page, round } = await queryEntries(meta.value.key, filters.value)
    if (current !== requestNumber) return
    await applyPage(page, round)
  } catch (error) {
    if (current === requestNumber) errorMessage.value = error instanceof Error ? error.message : '业务列表读取失败'
  }
}

onMounted(async () => {
  meta.value = await moduleMeta(props.moduleKey)
  await silentReload()
  refreshRounds()
})
</script>
