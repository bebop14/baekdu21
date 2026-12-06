import { describe, expect, it } from 'vitest'
import { formatDate, orderColor, summarize, type TimelineEntry } from '../../utils/hikeStats'

describe('orderColor', () => {
  it('1차는 진한 빨강, 마지막 차수는 주황', () => {
    expect(orderColor(1, 45)).toBe('hsl(0, 85%, 45%)')
    expect(orderColor(45, 45)).toBe('hsl(28, 95%, 52%)')
  })
  it('차수 미기재(999)는 기본 빨강', () => {
    expect(orderColor(999, 45)).toBe('#dc2626')
  })
})

describe('formatDate', () => {
  it('ISO 날짜를 점 표기로', () => {
    expect(formatDate('2025-03-15')).toBe('2025.03.15')
    expect(formatDate(null)).toBe('')
  })
})

describe('summarize', () => {
  const entries: TimelineEntry[] = [
    { file: 'b.gpx', name: '', order: 2, date: '2026-11-28', distanceKm: 7.9, ascentM: 486 },
    { file: 'a.gpx', name: '', order: 1, date: '2025-03-15', distanceKm: 14.3, ascentM: 640 },
    { file: 'x.gpx', name: '', order: 999, date: '2027-01-01', distanceKm: 100, ascentM: 9999 },
  ]
  it('차수 있는 기록만 합산하고 기간을 계산한다', () => {
    expect(summarize(entries)).toEqual({
      hikes: 2,
      totalKm: 22.2,
      totalAscentM: 1126,
      startDate: '2025-03-15',
      endDate: '2026-11-28',
      days: 624,
    })
  })
  it('빈 목록', () => {
    expect(summarize([])).toEqual({
      hikes: 0, totalKm: 0, totalAscentM: 0, startDate: null, endDate: null, days: 0,
    })
  })
})
