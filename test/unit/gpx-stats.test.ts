import { describe, expect, it } from 'vitest'
import stats from '../../scripts/gpx-stats.cjs'

const { parseOrder, parseDate, parseTitle, parseTrackPoints, computeTrackStats, buildTimelineEntry } = stats

describe('parseOrder', () => {
  it('이름 속 N차를 읽는다', () => {
    expect(parseOrder('45차 48구간 마산봉 진부령 (2026/11/28)')).toBe(45)
    expect(parseOrder('이우백두 28차 25구간 이화령')).toBe(28)
  })
  it('차수가 없으면 999', () => {
    expect(parseOrder('38구간 백복령 ~ 이기령')).toBe(999)
  })
})

describe('parseDate', () => {
  it('4자리·2자리 연도를 모두 ISO로 바꾼다', () => {
    expect(parseDate('1차 4구간 (2025/03/15)')).toBe('2025-03-15')
    expect(parseDate('34차 12구간 덕산재 (26/08/08)')).toBe('2026-08-08')
    expect(parseDate('31차 34구간 화방재 도래기재(2026/06/13)')).toBe('2026-06-13')
  })
  it('날짜가 없으면 null', () => {
    expect(parseDate('6구간 복성이재')).toBeNull()
  })
})

describe('parseTitle', () => {
  it('차수·날짜·이우백두 접두어를 지운다', () => {
    expect(parseTitle('이우백두 28차 25구간 이화령 조령3관문 (2026/05/16)')).toBe('25구간 이화령 조령3관문')
    expect(parseTitle('40차 43구간 이우백두 진고개 두로봉 (2026/10/09)')).toBe('43구간 진고개 두로봉')
  })
  it('밑줄을 공백으로 바꾸고 구간 번호에 "구간"을 붙인다', () => {
    expect(parseTitle('27차 이우백두_6_복성이재_중재_지지계곡 (2026/05/02)')).toBe('6구간 복성이재 중재 지지계곡')
    expect(parseTitle('38차 37_댓재_이기령_부수베리 (26/09/19)')).toBe('37구간 댓재 이기령 부수베리')
  })
  it('이미 "구간"이 붙어 있으면 그대로 둔다', () => {
    expect(parseTitle('21차 35B구간 화방재 두문동재 (2026/01/31)')).toBe('35B구간 화방재 두문동재')
    expect(parseTitle('32차 21-22구간 늘재 밀재 (2026/06/27)')).toBe('21-22구간 늘재 밀재')
  })
})

const sampleGpx = `<?xml version="1.0"?>
<gpx><trk><name>2차 18구간 지기재_화령재 (2025/04/12)</name><trkseg>
<trkpt lat="36.0" lon="128.0"><ele>300</ele></trkpt>
<trkpt lat="36.01" lon="128.0"><ele>400</ele></trkpt>
<trkpt lat="36.02" lon="128.0"><ele>350</ele></trkpt>
<trkpt lat="36.03" lon="128.0"><ele>420</ele></trkpt>
</trkseg></trk></gpx>`

describe('트랙 통계', () => {
  it('트랙 포인트를 읽는다', () => {
    const pts = parseTrackPoints(sampleGpx)
    expect(pts).toHaveLength(4)
    expect(pts[1]).toEqual({ lat: 36.01, lon: 128.0, ele: 400 })
  })
  it('거리와 누적 오르막을 계산한다', () => {
    // 위도 0.01° ≈ 1.11km × 3 = 3.3km, 오르막 100 + 70 = 170m
    expect(computeTrackStats(parseTrackPoints(sampleGpx))).toEqual({ distanceKm: 3.3, ascentM: 170 })
  })
  it('고도가 없는 포인트는 오르막 계산에서 빠진다', () => {
    const pts = [
      { lat: 36, lon: 128, ele: null },
      { lat: 36.01, lon: 128, ele: 500 },
    ]
    expect(computeTrackStats(pts).ascentM).toBe(0)
  })
  it('timeline 항목을 만든다', () => {
    expect(buildTimelineEntry('a.gpx', sampleGpx)).toEqual({
      file: 'a.gpx',
      name: '2차 18구간 지기재_화령재 (2025/04/12)',
      order: 2,
      title: '18구간 지기재 화령재',
      date: '2025-04-12',
      distanceKm: 3.3,
      ascentM: 170,
    })
  })
})
