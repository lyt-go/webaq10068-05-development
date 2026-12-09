<template>
  <section class="handoff-panel" data-testid="rounds-panel">
    <h3>断网交班 · 查询结果复核</h3>
    <p class="panel-tip">每点一次「查询」就留存一轮核对快照；断网重开后可从「断网交班」入口按轮次导出，接班人按那张清单办理。</p>
    <p v-if="!groups.length" class="empty-state" data-testid="rounds-empty">
      当前没有任何核对留痕，不能把缺少资料交成零条清单，请先执行查询。
    </p>
    <article v-for="group in groups" :key="group.signature" class="round-group" :data-testid="`group-${group.signature}`">
      <h4>查询条件：{{ describeFilters(group.filters) }}</h4>
      <div v-for="round in group.rounds" :key="round.round" class="round-line" :data-testid="`round-line-${round.round}`">
        <div class="round-meta">
          <strong>第 {{ round.round }} 轮核对</strong>
          <span>{{ round.total }} 条记录</span>
          <span>{{ formatTime(round.checkedAt) }}</span>
        </div>
        <ul class="round-items">
          <li v-for="item in round.items" :key="String(item.id)">
            编号 {{ item.id }} · {{ item['存储类型'] }} · {{ item.status }}
          </li>
          <li v-if="!round.items.length" class="zero-list">本轮核对结果为 0 条（已核对的零条清单，可交班）</li>
        </ul>
        <button
          v-if="showExport"
          class="btn ghost"
          type="button"
          :data-testid="`round-export-${round.round}`"
          @click="$emit('export-round', round)"
        >
          按本轮清单导出
        </button>
      </div>
    </article>
  </section>
</template>

<script setup lang="ts">
import type { QueryRound, QueryRoundGroup } from '@/data/types'

defineProps<{ groups: QueryRoundGroup[]; showExport?: boolean }>()
defineEmits<{ (event: 'export-round', round: QueryRound): void }>()

function describeFilters(values: Record<string, string>): string {
  const pairs = Object.entries(values)
  if (!pairs.length) return '（无条件）'
  return pairs.map(([field, value]) => `${field}=${value}`).join('，')
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}
</script>
