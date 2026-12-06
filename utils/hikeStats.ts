// 완주 기록 통계·표시용 순수 함수

export interface TimelineEntry {
  file: string
  name: string
  order: number
  title?: string
  date?: string | null
  distanceKm?: number
  ascentM?: number
}

export interface HikeSummary {
  hikes: number
  totalKm: number
  totalAscentM: number
  startDate: string | null
  endDate: string | null
  days: number
}

const NO_ORDER = 999

export function isNumbered(entry: TimelineEntry): boolean {
  return entry.order < NO_ORDER
}

// 1차(진한 빨강) → 45차(주황)로 이어지는 그라데이션
// 등산 지도의 등산로 색과 비슷해 초록 숲 위에서 잘 보임
export function orderColor(order: number, total: number): string {
  if (order >= NO_ORDER || total <= 1) return '#dc2626'
  const t = Math.min(1, Math.max(0, (order - 1) / (total - 1)))
  const hue = Math.round(0 + 28 * t)
  const sat = Math.round(85 + (95 - 85) * t)
  const light = Math.round(45 + (52 - 45) * t)
  return `hsl(${hue}, ${sat}%, ${light}%)`
}

export function formatDate(iso: string | null | undefined): string {
  return iso ? iso.replace(/-/g, '.') : ''
}

function daysBetweenInclusive(start: string, end: string): number {
  const ms = Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)
  return Math.round(ms / 86_400_000) + 1
}

export function summarize(entries: TimelineEntry[]): HikeSummary {
  const numbered = entries.filter(isNumbered)
  const dates = numbered.map(e => e.date).filter((d): d is string => !!d).sort()
  const startDate = dates[0] ?? null
  const endDate = dates[dates.length - 1] ?? null
  const totalKm = numbered.reduce((sum, e) => sum + (e.distanceKm ?? 0), 0)
  return {
    hikes: numbered.length,
    totalKm: Math.round(totalKm * 10) / 10,
    totalAscentM: numbered.reduce((sum, e) => sum + (e.ascentM ?? 0), 0),
    startDate,
    endDate,
    days: startDate && endDate ? daysBetweenInclusive(startDate, endDate) : 0,
  }
}
