<template>
  <div class="app-container">
    <!-- 지도 (전체 화면) -->
    <div
      id="map"
      role="application"
      aria-label="백두대간 종주 경로 지도"
    ></div>

    <!-- 지도 위 오버레이 패널 -->
    <div class="overlay-panel" v-show="!isFinale">
      <div class="panel-header">
        <h1 class="title">이우백두 21기</h1>
        <button
          class="collapse-btn"
          @click="isPanelExpanded = !isPanelExpanded"
          :aria-label="isPanelExpanded ? '패널 접기' : '패널 펼치기'"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline v-if="isPanelExpanded" points="18,15 12,9 6,15" />
            <polyline v-else points="6,9 12,15 18,9" />
          </svg>
        </button>
      </div>

      <!-- 진행 현황 (항상 표시) -->
      <div class="progress-info">
        <div class="progress-bar-container">
          <div
            class="progress-bar-fill"
            :class="{ complete: isComplete }"
            :style="{ width: progressPercent + '%' }"
          ></div>
        </div>
        <span class="progress-text" :class="{ complete: isComplete }">
          <template v-if="isComplete">완주! </template>{{ lastOrder }} / {{ TOTAL_HIKES }}차 완료
        </span>
        <button
          v-if="isComplete"
          type="button"
          class="finale-btn"
          @click="startFinale"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 20 L9.5 8 L13 14 L15.5 10 L21 20 Z" />
          </svg>
          완주 기념 보기
        </button>
      </div>

      <!-- 접기/펼치기 영역 -->
      <div class="collapsible" v-show="isPanelExpanded">
        <p class="subtitle">백두대간 종주 기록</p>

        <!-- 토글 컨트롤 -->
        <div class="controls">
          <label class="toggle-label">
            <span class="toggle-text">완료 구간만 보기</span>
            <button
              type="button"
              role="switch"
              :aria-checked="showCompletedOnly"
              class="toggle-switch"
              :class="{ active: showCompletedOnly }"
              @click="showCompletedOnly = !showCompletedOnly"
            >
              <span class="toggle-knob"></span>
            </button>
          </label>
          <label class="toggle-label">
            <span class="toggle-text">마커 표시</span>
            <button
              type="button"
              role="switch"
              :aria-checked="showMarkers"
              class="toggle-switch"
              :class="{ active: showMarkers }"
              @click="showMarkers = !showMarkers"
            >
              <span class="toggle-knob"></span>
            </button>
          </label>
        </div>
      </div>
    </div>

    <!-- 타임라인 슬라이더 (완료 구간 보기 모드에서만 표시) -->
    <div v-if="showCompletedOnly && timelineEntries.length > 0 && !isFinale" class="timeline-panel">
      <div class="timeline-header">
        <button
          class="play-btn"
          :class="{ playing: isPlaying }"
          @click="togglePlay"
          :aria-label="isPlaying ? '정지' : '재생'"
        >
          <svg v-if="!isPlaying" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <polygon points="5,3 19,12 5,21" />
          </svg>
          <svg v-else viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <rect x="5" y="3" width="4" height="18" />
            <rect x="15" y="3" width="4" height="18" />
          </svg>
        </button>
        <span class="timeline-label">
          {{ currentStepLabel }}
        </span>
      </div>
      <input
        type="range"
        class="timeline-slider"
        :min="0"
        :max="timelineEntries.length"
        v-model.number="timelineStep"
        :aria-label="'산행 진행 타임라인'"
        @input="onSliderInput"
      />
      <div class="timeline-ticks">
        <span>시작</span>
        <span>{{ lastOrder }}차 완료</span>
      </div>
    </div>

    <!-- 완주 기념 재생: 1차부터 차례로 그려지는 동안 표시 -->
    <div v-if="isFinale" class="finale-caption" aria-live="polite">
      <Transition name="caption" mode="out-in">
        <div v-if="finaleEntry" :key="finaleEntry.order" class="caption-body">
          <span class="caption-order" :style="{ color: orderColor(finaleEntry.order, TOTAL_HIKES) }">
            {{ finaleEntry.order }}<small>차</small>
          </span>
          <span class="caption-meta">
            <span class="caption-title">{{ finaleEntry.title || finaleEntry.name }}</span>
            <span class="caption-date">{{ formatDate(finaleEntry.date) }}</span>
          </span>
        </div>
        <div v-else key="intro" class="caption-body">
          <span class="caption-intro">이우백두 21기 · 백두대간 {{ TOTAL_HIKES }}차의 기록</span>
        </div>
      </Transition>
    </div>

    <div v-if="isFinale" class="finale-footer">
      <div class="finale-progress">
        <div
          class="finale-progress-fill"
          :style="{ width: (finaleStep / Math.max(1, finaleEntries.length)) * 100 + '%' }"
        ></div>
      </div>
      <div class="finale-counters">
        <span><strong>{{ finaleStep }}</strong> / {{ finaleEntries.length }}차</span>
        <span>계획 거리 약 <strong>{{ Math.round(finaleTotals.totalKm).toLocaleString('ko-KR') }}</strong> km</span>
        <span>오르막 약 <strong>{{ (Math.round(finaleTotals.totalAscentM / 100) * 100).toLocaleString('ko-KR') }}</strong> m</span>
        <button type="button" class="skip-btn" @click="skipFinale">건너뛰기</button>
      </div>
    </div>

    <CompletionCelebration
      v-if="showCelebration"
      :summary="summary"
      :entries="timelineEntries"
      :total="TOTAL_HIKES"
      @close="showCelebration = false"
      @replay="startFinale"
    />

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, onUnmounted, nextTick } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet-gpx'
import { formatDate, isNumbered, orderColor, summarize, type TimelineEntry } from '~/utils/hikeStats'

const config = useRuntimeConfig()
const baseURL = config.app.baseURL || '/'

const defaultIcon = L.icon({
  iconUrl: `${baseURL}marker-icon.png`,
  iconRetinaUrl: `${baseURL}marker-icon-2x.png`,
  shadowUrl: `${baseURL}marker-shadow.png`,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

const showMarkers = ref(true)
const showCompletedOnly = ref(true)
const isPanelExpanded = ref(false)
let map: L.Map | null = null
let gpxLayers: any[] = []
let markerLayers: L.Marker[] = []
// clearGpxLayers 호출 시 증가 — 이전 세대의 비동기 GPX 로드 결과는 무시
let loadGeneration = 0

const dataFiles = ref<string[]>([])
const completedFiles = ref<string[]>([])


// 타임라인 관련
const timelineEntries = ref<TimelineEntry[]>([])
const timelineStep = ref(0)
const isPlaying = ref(false)
let playTimer: ReturnType<typeof setInterval> | null = null

// 전체 산행 차수 (45차가 마지막 산행)
const TOTAL_HIKES = 45

const progressPercent = computed(() =>
  Math.min(100, Math.round((lastOrder.value / TOTAL_HIKES) * 100))
)

// 타임라인 파일 URL 목록 (진행 순서)
const timelineFileUrls = computed(() =>
  timelineEntries.value.map(e => `${baseURL}completed/${e.file}`)
)

// 현재 타임라인 스텝에 해당하는 파일들
const timelineFiles = computed(() => {
  if (timelineStep.value >= timelineFileUrls.value.length) {
    return timelineFileUrls.value
  }
  return timelineFileUrls.value.slice(0, timelineStep.value)
})

// 마지막 산행 차수 (차수 미기재 항목(999) 제외)
const lastOrder = computed(() =>
  timelineEntries.value.reduce((max, e) => (e.order < 999 && e.order > max ? e.order : max), 0)
)

const isComplete = computed(() => lastOrder.value >= TOTAL_HIKES)
const summary = computed(() => summarize(timelineEntries.value))

const completedUrl = (file: string) => `${baseURL}completed/${file}`

// 완료 구간은 차수에 따라 1차(진한 빨강) → 45차(주황) 그라데이션
const orderByUrl = computed(
  () => new Map(timelineEntries.value.map(e => [completedUrl(e.file), e.order]))
)
function completedColor(url: string) {
  return orderColor(orderByUrl.value.get(url) ?? 999, TOTAL_HIKES)
}

const currentStepLabel = computed(() => {
  const total = timelineEntries.value.length
  const step = timelineStep.value
  if (step === 0) return '시작 전'
  if (step >= total) return `${lastOrder.value}차 완료`
  const entry = timelineEntries.value[step - 1]
  return `${entry.order}차 — ${entry.title || entry.name.replace(/^\d+차\s*/, '')}`
})

const gpxFiles = computed(() =>
  showCompletedOnly.value ? completedFiles.value : dataFiles.value
)

const trackColor = computed<string | ((url: string) => string)>(() =>
  showCompletedOnly.value ? completedColor : '#dc2626'
)

async function fetchFileLists() {
  const dataRes = await fetch(`${baseURL}data/filelist.json`)
  dataFiles.value = (await dataRes.json()).map((f: string) => `${baseURL}data/${f}`)
  const completedRes = await fetch(`${baseURL}completed/filelist.json`)
  completedFiles.value = (await completedRes.json()).map((f: string) => `${baseURL}completed/${f}`)
  const timelineRes = await fetch(`${baseURL}completed/timeline.json`)
  timelineEntries.value = await timelineRes.json()
}

function clearGpxLayers() {
  loadGeneration++
  gpxLayers.forEach(layer => map?.removeLayer(layer))
  gpxLayers = []
  clearMarkers()
}

function clearMarkers() {
  markerLayers.forEach(marker => map?.removeLayer(marker))
  markerLayers = []
}

function toggleMarkerVisibility() {
  if (showMarkers.value) {
    if (markerLayers.length === 0) {
      gpxLayers.forEach(gpxLayer => {
        addMarkerForGpxLayer(gpxLayer)
      })
    } else {
      markerLayers.forEach(marker => marker.addTo(map!))
    }
  } else {
    markerLayers.forEach(marker => map?.removeLayer(marker))
  }
}

function addMarkerForGpxLayer(gpxLayer: any) {
  if (!map) return
  let startLatLng: L.LatLng | null = null
  gpxLayer.getLayers().forEach((layer: any) => {
    if (!startLatLng && layer.getLatLngs) {
      const latlngs = layer.getLatLngs()
      if (latlngs && latlngs.length > 0) {
        startLatLng = Array.isArray(latlngs[0]) ? latlngs[0][0] : latlngs[0]
      }
    }
  })
  if (startLatLng) {
    const title = gpxLayer.get_name() || ''
    const marker = L.marker(startLatLng, { icon: defaultIcon }).bindPopup(title)
    if (showMarkers.value) {
      marker.addTo(map!)
    }
    markerLayers.push(marker)
  }
}

function loadGpxFilesFromList(
  files: string[],
  color: string | ((url: string) => string),
  fitMap: boolean = true,
  weight: number = 5
): any[] {
  if (!map) return []
  const bounds = new L.LatLngBounds()
  const generation = loadGeneration
  const created: any[] = []

  let completedLoads = 0

  files.forEach((gpxUrl) => {
    const gpxLayer = new (window as any).L.GPX(gpxUrl, {
      async: true,
      markers: {
        startIcon: false,
        endIcon: false,
        shadowUrl: false,
        wptIcon: false
      },
      polyline_options: {
        color: typeof color === 'function' ? color(gpxUrl) : color,
        weight,
        opacity: 1
      }
    }).on('loaded', function(e: any) {
      if (generation !== loadGeneration) return
      bounds.extend(e.target.getBounds())
      addMarkerForGpxLayer(e.target)

      completedLoads++
      if (completedLoads === files.length && bounds.isValid() && fitMap) {
        map!.fitBounds(bounds, { padding: [20, 20] })
      }
    }).addTo(map)
    gpxLayers.push(gpxLayer)
    created.push(gpxLayer)
  })

  return created
}

function loadGpxFiles() {
  loadGpxFilesFromList(gpxFiles.value, trackColor.value)
}

// 타임라인 슬라이더 조작 시
function onSliderInput() {
  stopPlay()
  clearGpxLayers()
  if (timelineStep.value === 0) return
  loadGpxFilesFromList(timelineFiles.value, completedColor)
}

// 재생/정지
function togglePlay() {
  if (isPlaying.value) {
    stopPlay()
  } else {
    startPlay()
  }
}

function startPlay() {
  if (timelineFileUrls.value.length === 0) return

  // 이미 끝까지 갔으면 처음부터
  if (timelineStep.value >= timelineFileUrls.value.length) {
    timelineStep.value = 0
    clearGpxLayers()
  }

  isPlaying.value = true
  playTimer = setInterval(() => {
    if (timelineStep.value >= timelineFileUrls.value.length) {
      stopPlay()
      return
    }
    timelineStep.value++
    // 새로 추가된 파일 하나만 로드
    const newFile = timelineFileUrls.value[timelineStep.value - 1]
    if (newFile) {
      loadGpxFilesFromList([newFile], completedColor, false)
    }
  }, 800)
}

function stopPlay() {
  isPlaying.value = false
  if (playTimer) {
    clearInterval(playTimer)
    playTimer = null
  }
}

// ---- 완주 기념 재생 ----
// 백두대간 남한 구간 전체(지리산 ~ 진부령)가 들어오는 범위
const DAEGAN_BOUNDS = L.latLngBounds([35.2, 127.35], [38.4, 128.75])
const FINALE_INTERVAL_MS = 900

const isFinale = ref(false)
const finaleStep = ref(0)
const showCelebration = ref(false)
let finaleTimer: ReturnType<typeof setInterval> | null = null
let celebrationTimer: ReturnType<typeof setTimeout> | null = null
let markersBeforeFinale = true
// 재생을 새로 시작/종료할 때마다 증가 — 지도 이동을 기다리는 동안 상태가 바뀌었는지 확인용
let finaleRun = 0
let newestLayers: any[] = []

const finaleEntries = computed(() => timelineEntries.value.filter(isNumbered))
const finaleEntry = computed(() =>
  finaleStep.value > 0 ? finaleEntries.value[finaleStep.value - 1] : null
)
const finaleTotals = computed(() => summarize(finaleEntries.value.slice(0, finaleStep.value)))

// 지도 이동 애니메이션이 끝날 때까지 대기 (moveend가 안 오면 timeoutMs 후 진행)
function waitForMapMoveEnd(timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(fallback)
      map?.off('moveend', done)
      resolve()
    }
    const fallback = setTimeout(done, timeoutMs)
    map?.once('moveend', done)
  })
}

function clearFinaleTimers() {
  if (finaleTimer) clearInterval(finaleTimer)
  if (celebrationTimer) clearTimeout(celebrationTimer)
  finaleTimer = null
  celebrationTimer = null
}

// 직전에 그린 구간의 강조(굵은 선)를 해제
function settleNewest() {
  newestLayers.forEach(layer => layer.setStyle?.({ weight: 5 }))
  newestLayers = []
}

async function startFinale() {
  if (!map || finaleEntries.value.length === 0) return
  stopPlay()
  clearFinaleTimers()
  showCelebration.value = false

  if (!showCompletedOnly.value) {
    showCompletedOnly.value = true
    await nextTick()
  }
  if (!isFinale.value) markersBeforeFinale = showMarkers.value
  showMarkers.value = false
  clearGpxLayers()
  newestLayers = []
  finaleStep.value = 0
  isFinale.value = true
  const run = ++finaleRun

  // 지도가 움직이는 도중에 경로를 그리면 엉뚱한 위치에 그려졌다가 이동하므로
  // 이동이 끝난 뒤에 1차부터 그리기 시작
  const moveDone = waitForMapMoveEnd(2000)
  map.flyToBounds(DAEGAN_BOUNDS, { duration: 1.2 })
  await moveDone
  if (run !== finaleRun || !isFinale.value) return

  finaleTimer = setInterval(() => {
    if (finaleStep.value >= finaleEntries.value.length) {
      finishFinale()
      return
    }
    settleNewest()
    finaleStep.value++
    const entry = finaleEntries.value[finaleStep.value - 1]
    newestLayers = loadGpxFilesFromList([completedUrl(entry.file)], completedColor, false, 9)
  }, FINALE_INTERVAL_MS)
}

function finishFinale() {
  finaleRun++
  clearFinaleTimers()
  settleNewest()
  isFinale.value = false
  timelineStep.value = timelineFileUrls.value.length
  showMarkers.value = markersBeforeFinale
  celebrationTimer = setTimeout(() => {
    showCelebration.value = true
  }, 700)
}

// 남은 구간을 한 번에 그리고 바로 축하 화면으로
async function skipFinale() {
  const remaining = finaleEntries.value.slice(finaleStep.value).map(e => completedUrl(e.file))
  finaleStep.value = finaleEntries.value.length
  finishFinale()
  const run = finaleRun
  // 지도 이동이 끝난 뒤에 남은 구간을 그려야 위치가 어긋나지 않음
  const moveDone = waitForMapMoveEnd(1200)
  map?.flyToBounds(DAEGAN_BOUNDS, { duration: 0.6 })
  await moveDone
  if (run !== finaleRun) return // 그 사이 "다시 보기"로 새 재생이 시작됨
  loadGpxFilesFromList(remaining, completedColor, false)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && isFinale.value) skipFinale()
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  map = L.map('map').setView([36.8, 127.8], 8)
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map)
  await fetchFileLists()
  // 초기: 타임라인을 최대로 설정 (전체 표시)
  timelineStep.value = timelineFileUrls.value.length
  // 공유 링크(?finale)로 들어오면 완주 기념 재생을 바로 시작
  if (isComplete.value && new URLSearchParams(window.location.search).has('finale')) {
    startFinale()
  } else {
    loadGpxFiles()
  }
})

// showCompletedOnly 변경 시 재로드 + 타임라인 리셋
watch(showCompletedOnly, (val) => {
  stopPlay()
  if (val) {
    timelineStep.value = timelineFileUrls.value.length
  }
  clearGpxLayers()
  loadGpxFiles()
})

// showMarkers 변경 시 마커만 show/hide
watch(showMarkers, toggleMarkerVisibility)

onUnmounted(() => {
  stopPlay()
  clearFinaleTimers()
  window.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
.app-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
}

#map {
  position: absolute;
  inset: 0;
  z-index: 0;
}

/* 경로에 얇은 어두운 테두리 효과 */
#map :deep(.leaflet-overlay-pane svg) {
  filter: drop-shadow(0 0 1px rgba(15, 23, 42, 0.9)) drop-shadow(0 0 2px rgba(15, 23, 42, 0.5));
}

/* 오버레이 패널 */
.overlay-panel {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 1000;
  background: rgba(26, 26, 46, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-radius: 14px;
  padding: 16px 20px;
  color: #e2e8f0;
  min-width: 220px;
  max-width: 300px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.title {
  margin: 0;
  font-size: 1.1em;
  font-weight: 700;
  color: #fff;
  letter-spacing: -0.02em;
}

.collapse-btn {
  display: none;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  line-height: 0;
  flex-shrink: 0;
  transition: color 0.15s ease, background 0.15s ease;
}

.collapse-btn:hover {
  color: #e2e8f0;
  background: rgba(255, 255, 255, 0.1);
}

.collapse-btn:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}

.collapsible {
  margin-top: 12px;
}

.subtitle {
  margin: 0 0 12px;
  font-size: 0.8em;
  color: #94a3b8;
  font-weight: 400;
}

/* 진행 현황 */
.progress-info {
  margin-bottom: 14px;
}

.progress-bar-container {
  width: 100%;
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 6px;
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #22c55e, #4ade80);
  border-radius: 3px;
  transition: width 0.6s ease;
}

.progress-text {
  font-size: 0.75em;
  color: #94a3b8;
}

.progress-bar-fill.complete {
  background: linear-gradient(90deg, #b91c1c, #ea580c 60%, #f97316);
}

.progress-text.complete {
  color: #fbbf24;
  font-weight: 600;
}

.finale-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  margin-top: 10px;
  padding: 9px 0;
  border: none;
  border-radius: 10px;
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
  color: #1a1a2e;
  font-size: 0.85em;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 2px 12px rgba(245, 158, 11, 0.35);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.finale-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(245, 158, 11, 0.5);
}

.finale-btn:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}

/* 완주 기념 재생 */
.finale-caption {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  width: min(520px, calc(100vw - 24px));
  background: rgba(26, 26, 46, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-radius: 16px;
  padding: 14px 20px;
  color: #e2e8f0;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.35);
}

.caption-body {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 52px;
}

.caption-order {
  font-size: 2.6em;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  min-width: 2.2em;
  text-align: right;
}

.caption-order small {
  font-size: 0.4em;
  font-weight: 600;
  margin-left: 2px;
}

.caption-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.caption-title {
  font-size: 1.05em;
  font-weight: 600;
  color: #fff;
}

.caption-date {
  font-size: 0.8em;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.caption-intro {
  width: 100%;
  text-align: center;
  font-size: 1em;
  font-weight: 600;
  color: #e2e8f0;
}

.caption-enter-active,
.caption-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.caption-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.caption-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.finale-footer {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  width: min(520px, calc(100vw - 24px));
  background: rgba(26, 26, 46, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-radius: 14px;
  padding: 12px 18px;
  color: #cbd5e1;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.35);
}

.finale-progress {
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 10px;
}

.finale-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #b91c1c, #ea580c 60%, #f97316);
  background-size: 520px 100%;
  border-radius: 3px;
  transition: width 0.4s ease;
}

.finale-counters {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 0.8em;
  font-variant-numeric: tabular-nums;
}

.finale-counters strong {
  color: #fff;
  font-size: 1.15em;
}

.skip-btn {
  margin-left: auto;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 8px;
  color: #e2e8f0;
  font-size: 0.95em;
  padding: 6px 12px;
  cursor: pointer;
}

.skip-btn:hover {
  background: rgba(255, 255, 255, 0.18);
}

.skip-btn:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .caption-enter-active,
  .caption-leave-active {
    transition: none;
  }
}

/* 토글 컨트롤 */
.controls {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.toggle-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
}

.toggle-text {
  font-size: 0.85em;
  color: #cbd5e1;
  user-select: none;
}

.toggle-switch {
  position: relative;
  width: 44px;
  height: 24px;
  background: rgba(255, 255, 255, 0.15);
  border: none;
  border-radius: 12px;
  cursor: pointer;
  transition: background 0.2s ease;
  flex-shrink: 0;
  padding: 0;
}

.toggle-switch:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}

.toggle-switch.active {
  background: #22c55e;
}

.toggle-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 20px;
  height: 20px;
  background: #fff;
  border-radius: 50%;
  transition: transform 0.2s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}

.toggle-switch.active .toggle-knob {
  transform: translateX(20px);
}

/* 타임라인 패널 */
.timeline-panel {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  background: rgba(26, 26, 46, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-radius: 14px;
  padding: 12px 20px 10px;
  min-width: 320px;
  max-width: 500px;
  width: calc(100vw - 48px);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
}

.timeline-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.play-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: #2563eb;
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.2s ease;
}

.play-btn:hover {
  background: #1d4ed8;
}

.play-btn:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}

.play-btn.playing {
  background: #dc2626;
}

.play-btn.playing:hover {
  background: #b91c1c;
}

.timeline-label {
  font-size: 0.85em;
  color: #e2e8f0;
  font-weight: 500;
}

/* 슬라이더 커스텀 스타일 */
.timeline-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 6px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

.timeline-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #2563eb;
  border: 3px solid #fff;
  cursor: pointer;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
}

.timeline-slider::-moz-range-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #2563eb;
  border: 3px solid #fff;
  cursor: pointer;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
}

.timeline-slider:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}

.timeline-ticks {
  display: flex;
  justify-content: space-between;
  font-size: 0.7em;
  color: #64748b;
  margin-top: 4px;
}

/* 모바일 반응형 */
@media (max-width: 480px) {
  .overlay-panel {
    top: 8px;
    left: 8px;
    right: 8px;
    max-width: none;
    padding: 12px 16px;
  }

  .title {
    font-size: 1em;
  }

  .collapse-btn {
    display: flex;
  }

  .progress-info {
    margin-bottom: 0;
  }

  .finale-caption {
    top: 10px;
    padding: 10px 14px;
  }

  .caption-order {
    font-size: 2em;
  }

  .caption-title {
    font-size: 0.95em;
  }

  .finale-footer {
    bottom: 12px;
    padding: 10px 14px;
  }

  .finale-counters {
    gap: 10px;
    font-size: 0.75em;
  }

  .timeline-panel {
    bottom: 12px;
    min-width: auto;
    width: calc(100vw - 24px);
    padding: 10px 14px 8px;
  }
}

/* 데스크탑에서는 항상 펼침 상태 유지 */
@media (min-width: 481px) {
  .collapsible {
    display: block !important;
  }
}
</style>
