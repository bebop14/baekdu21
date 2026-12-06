// GPX 이름/트랙에서 차수·날짜·거리·누적 오르막을 뽑아내는 순수 함수 모음
// (generate-gpx-list.cjs에서 사용, test/unit에서 검증)

const NO_ORDER = 999

// "1차", "22차" 등에서 차수 추출 (없으면 999)
function parseOrder(name) {
  const m = name.match(/(\d+)차/)
  return m ? parseInt(m[1], 10) : NO_ORDER
}

// "(2025/03/15)", "(26/08/08)" → "2025-03-15" (없으면 null)
function parseDate(name) {
  const m = name.match(/(\d{4}|\d{2})\/(\d{1,2})\/(\d{1,2})/)
  if (!m) return null
  const year = m[1].length === 2 ? `20${m[1]}` : m[1]
  return `${year}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
}

// 화면 표시용 구간 이름: 차수·날짜·"이우백두" 접두어 제거, 밑줄 → 공백
function parseTitle(name) {
  const title = name
    .replace(/\d+차/, '')
    .replace(/\(?\s*(\d{4}|\d{2})\/\d{1,2}\/\d{1,2}\s*\)?/, '')
    .replace(/이우백두/g, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  // "6 복성이재 ..." 처럼 구간 번호만 있으면 "6구간"으로 보정
  return title.replace(/^(\d+[AB]?)\s/, '$1구간 ')
}

function haversineKm(a, b) {
  const R = 6371
  const toRad = d => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

// GPX 문자열에서 트랙 포인트 추출
function parseTrackPoints(gpx) {
  const points = []
  const re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>|<trkpt\b([^>]*)\/>/g
  let m
  while ((m = re.exec(gpx))) {
    const attrs = m[1] ?? m[3]
    const body = m[2] ?? ''
    const lat = attrs.match(/lat="([-\d.]+)"/)
    const lon = attrs.match(/lon="([-\d.]+)"/)
    if (!lat || !lon) continue
    const ele = body.match(/<ele>([-\d.]+)<\/ele>/)
    points.push({
      lat: parseFloat(lat[1]),
      lon: parseFloat(lon[1]),
      ele: ele ? parseFloat(ele[1]) : null,
    })
  }
  return points
}

// 거리(km, 소수 1자리)와 누적 오르막(m, 정수)
function computeTrackStats(points) {
  let km = 0
  let ascent = 0
  for (let i = 1; i < points.length; i++) {
    km += haversineKm(points[i - 1], points[i])
    const prev = points[i - 1].ele
    const cur = points[i].ele
    if (prev !== null && cur !== null && cur > prev) ascent += cur - prev
  }
  return { distanceKm: Math.round(km * 10) / 10, ascentM: Math.round(ascent) }
}

// GPX 파일 하나 → timeline 항목
function buildTimelineEntry(file, gpx) {
  const nameMatch = gpx.match(/<name>(.*?)<\/name>/)
  const name = nameMatch ? nameMatch[1].trim() : ''
  return {
    file,
    name,
    order: parseOrder(name),
    title: parseTitle(name),
    date: parseDate(name),
    ...computeTrackStats(parseTrackPoints(gpx)),
  }
}

module.exports = {
  NO_ORDER,
  parseOrder,
  parseDate,
  parseTitle,
  parseTrackPoints,
  computeTrackStats,
  buildTimelineEntry,
}
