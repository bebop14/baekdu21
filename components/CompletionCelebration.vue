<template>
  <div class="celebration-backdrop" @click.self="$emit('close')">
    <div class="confetti" aria-hidden="true">
      <span
        v-for="piece in confetti"
        :key="piece.id"
        class="confetti-piece"
        :style="piece.style"
      ></span>
    </div>

    <section
      class="celebration-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
    >
      <p class="eyebrow">이우백두 21기</p>
      <h2 id="celebration-title" class="headline">백두대간 완주</h2>
      <p class="route">지리산 천왕봉에서 설악 진부령까지</p>

      <dl class="stats">
        <div class="stat">
          <dt>산행</dt>
          <dd><strong>{{ summary.hikes }}</strong>차</dd>
        </div>
        <div class="stat">
          <dt>계획 거리</dt>
          <dd>약 <strong>{{ Math.round(summary.totalKm).toLocaleString('ko-KR') }}</strong>km</dd>
        </div>
        <div class="stat">
          <dt>계획 누적 오르막</dt>
          <dd>약 <strong>{{ (Math.round(summary.totalAscentM / 100) * 100).toLocaleString('ko-KR') }}</strong>m</dd>
        </div>
        <div class="stat">
          <dt>함께한 시간</dt>
          <dd><strong>{{ summary.days.toLocaleString('ko-KR') }}</strong>일</dd>
        </div>
      </dl>
      <p class="period">
        {{ formatDate(summary.startDate) }} — {{ formatDate(summary.endDate) }}
      </p>

      <ol class="hike-list" aria-label="차수별 산행 기록">
        <li v-for="entry in numberedEntries" :key="entry.file" class="hike-item">
          <span class="hike-order" :style="{ background: orderColor(entry.order, total) }">
            {{ entry.order }}
          </span>
          <span class="hike-title">{{ entry.title || entry.name }}</span>
          <span class="hike-date">{{ formatDate(entry.date) }}</span>
        </li>
      </ol>

      <p class="footnote">거리·오르막은 산행 기획 당시의 계획 경로(GPX)로 계산한 값이라 실제 산행 기록과 다를 수 있어요.</p>

      <div class="actions">
        <button type="button" class="btn btn-secondary" @click="$emit('replay')">다시 보기</button>
        <button ref="closeBtn" type="button" class="btn btn-primary" @click="$emit('close')">지도 보기</button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { formatDate, isNumbered, orderColor, type HikeSummary, type TimelineEntry } from '~/utils/hikeStats'

const props = defineProps<{
  summary: HikeSummary
  entries: TimelineEntry[]
  total: number
}>()

const emit = defineEmits<{ close: []; replay: [] }>()

const closeBtn = ref<HTMLButtonElement | null>(null)

const numberedEntries = computed(() => props.entries.filter(isNumbered))

const CONFETTI_COLORS = ['#38bdf8', '#4ade80', '#facc15', '#f59e0b', '#f472b6', '#ffffff']
const confetti = Array.from({ length: 70 }, (_, i) => ({
  id: i,
  style: {
    left: `${Math.random() * 100}%`,
    background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    animationDelay: `${Math.random() * 2.5}s`,
    animationDuration: `${3 + Math.random() * 3}s`,
    transform: `rotate(${Math.random() * 360}deg)`,
  },
}))

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  closeBtn.value?.focus()
})
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.celebration-backdrop {
  position: absolute;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: radial-gradient(ellipse at center, rgba(26, 26, 46, 0.55), rgba(10, 10, 24, 0.85));
  animation: fade-in 0.6s ease both;
}

.confetti {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.confetti-piece {
  position: absolute;
  top: -12px;
  width: 8px;
  height: 14px;
  border-radius: 2px;
  opacity: 0.9;
  animation-name: fall;
  animation-timing-function: linear;
  animation-iteration-count: 2;
  animation-fill-mode: both;
}

.celebration-card {
  position: relative;
  width: min(440px, 100%);
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  background: rgba(26, 26, 46, 0.96);
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-radius: 20px;
  padding: 28px 24px 20px;
  color: #e2e8f0;
  text-align: center;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.04), 0 24px 64px rgba(0, 0, 0, 0.5),
    0 0 80px rgba(245, 158, 11, 0.15);
  animation: rise 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

.eyebrow {
  margin: 0;
  font-size: 0.8em;
  letter-spacing: 0.2em;
  color: #94a3b8;
}

.headline {
  margin: 6px 0 4px;
  font-size: 2.1em;
  font-weight: 800;
  letter-spacing: -0.03em;
  background: linear-gradient(90deg, #f87171, #fb923c 55%, #fbbf24);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.route {
  margin: 0 0 20px;
  font-size: 0.9em;
  color: #cbd5e1;
}

.stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin: 0;
}

.stat {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 12px 8px;
}

.stat dt {
  font-size: 0.75em;
  color: #94a3b8;
  margin-bottom: 2px;
}

.stat dd {
  margin: 0;
  font-size: 0.85em;
  color: #cbd5e1;
}

.stat strong {
  font-size: 1.7em;
  font-weight: 700;
  color: #fff;
  margin-right: 2px;
  font-variant-numeric: tabular-nums;
}

.period {
  margin: 12px 0 18px;
  font-size: 0.8em;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.hike-list {
  list-style: none;
  margin: 0;
  padding: 6px;
  max-height: 220px;
  overflow-y: auto;
  text-align: left;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 12px;
}

.hike-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 6px;
  font-size: 0.8em;
}

.hike-order {
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85em;
  font-weight: 700;
  color: #fff;
  font-variant-numeric: tabular-nums;
}

.hike-title {
  flex: 1;
  min-width: 0;
  color: #e2e8f0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hike-date {
  flex-shrink: 0;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}

.footnote {
  margin: 12px 0 16px;
  font-size: 0.7em;
  color: #64748b;
}

.actions {
  display: flex;
  gap: 10px;
}

.btn {
  flex: 1;
  border: none;
  border-radius: 10px;
  padding: 11px 0;
  font-size: 0.9em;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;
}

.btn:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}

.btn-primary {
  background: #f59e0b;
  color: #1a1a2e;
}

.btn-primary:hover {
  background: #fbbf24;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: #e2e8f0;
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.18);
}

@keyframes fade-in {
  from { opacity: 0; }
}

@keyframes rise {
  from { opacity: 0; transform: translateY(24px) scale(0.96); }
}

@keyframes fall {
  to { top: 105%; transform: rotate(720deg) translateX(40px); }
}

@media (prefers-reduced-motion: reduce) {
  .celebration-backdrop,
  .celebration-card {
    animation: none;
  }
  .confetti {
    display: none;
  }
}

@media (max-width: 480px) {
  .celebration-card {
    padding: 22px 16px 16px;
  }
  .headline {
    font-size: 1.8em;
  }
}
</style>
