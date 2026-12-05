// Shared with the web app (src/lib/ethiopic.js). Keep both copies identical.
// Ethiopian (Ge'ez) calendar, computed entirely on the phone: works offline, no data needed.
// Conversion goes through the Julian Day Number (JDN).

const ETH_EPOCH = 1723856 // JDN of the Ethiopian epoch (Amete Mihret)

export function gregToJdn(y, m, d) {
  const a = Math.floor((14 - m) / 12)
  const yy = y + 4800 - a
  const mm = m + 12 * a - 3
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045
}

export function jdnToGreg(jdn) {
  const a = jdn + 32044
  const b = Math.floor((4 * a + 3) / 146097)
  const c = a - Math.floor((146097 * b) / 4)
  const d = Math.floor((4 * c + 3) / 1461)
  const e = c - Math.floor((1461 * d) / 4)
  const m = Math.floor((5 * e + 2) / 153)
  return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 }
}

export function ethToJdn(y, m, d) {
  return ETH_EPOCH + 365 + 365 * (y - 1) + Math.floor(y / 4) + 30 * m + d - 31
}

export function jdnToEth(jdn) {
  const r = (jdn - ETH_EPOCH) % 1461
  const n = (r % 365) + 365 * Math.floor(r / 1460)
  return {
    y: 4 * Math.floor((jdn - ETH_EPOCH) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460),
    m: Math.floor(n / 30) + 1,
    d: (n % 30) + 1,
  }
}

export const gregToEth = (date) => jdnToEth(gregToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate()))
export const ethToGreg = (y, m, d) => { const g = jdnToGreg(ethToJdn(y, m, d)); return new Date(g.y, g.m - 1, g.d) }
export const monthLength = (y, m) => (m < 13 ? 30 : y % 4 === 3 ? 6 : 5)
export const weekday = (jdn) => (jdn + 1) % 7 // 0 = Sunday

export const MONTHS = {
  en: ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miyazya', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'],
  am: ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'],
}
export const WEEKDAYS = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  am: ['እሑድ', 'ሰኞ', 'ማክሰ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'],
}
export const WEEKDAYS_LONG = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  am: ['እሑድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'],
}

// Public holidays on fixed Ethiopian dates [month, day, en, am].
const FIXED = [
  [1, 1, 'Enkutatash (New Year)', 'እንቁጣጣሽ (አዲስ ዓመት)'],
  [1, 17, 'Meskel', 'መስቀል'],
  [5, 11, 'Timket (Epiphany)', 'ጥምቀት'],
  [6, 23, 'Adwa Victory Day', 'የዓድዋ ድል በዓል'],
  [8, 27, 'Patriots’ Victory Day', 'የአርበኞች ቀን'],
  [9, 20, 'Downfall of the Derg', 'ግንቦት 20'],
]
// Moveable feasts for the years shown in the demo, by Gregorian date (Eid dates depend on the moon sighting).
const MOVEABLE = [
  ['2026-04-10', 'Siklet (Good Friday)', 'ስቅለት'],
  ['2026-04-12', 'Fasika (Easter)', 'ፋሲካ'],
  ['2026-03-20', 'Eid al-Fitr (expected)', 'ዒድ አል ፈጥር (የሚጠበቅ)'],
  ['2026-05-27', 'Eid al-Adha (expected)', 'ዒድ አል አድሃ (የሚጠበቅ)'],
  ['2026-08-26', 'Mawlid (expected)', 'መውሊድ (የሚጠበቅ)'],
  ['2027-04-30', 'Siklet (Good Friday)', 'ስቅለት'],
  ['2027-05-02', 'Fasika (Easter)', 'ፋሲካ'],
  ['2027-03-10', 'Eid al-Fitr (expected)', 'ዒድ አል ፈጥር (የሚጠበቅ)'],
  ['2027-05-16', 'Eid al-Adha (expected)', 'ዒድ አል አድሃ (የሚጠበቅ)'],
]

export function holidayOn(jdn, lang = 'en') {
  const e = jdnToEth(jdn)
  const f = FIXED.find(([m, d]) => m === e.m && d === e.d)
  if (f) return lang === 'am' ? f[3] : f[2]
  const g = jdnToGreg(jdn)
  const iso = `${g.y}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`
  if (g.m === 1 && g.d === 7) return lang === 'am' ? 'ገና' : 'Genna (Christmas)'
  if (g.m === 5 && g.d === 1) return lang === 'am' ? 'የሠራተኞች ቀን' : 'Labour Day'
  const mv = MOVEABLE.find(([d]) => d === iso)
  return mv ? (lang === 'am' ? mv[2] : mv[1]) : null
}

// Wednesday and Friday are fasting days in the Orthodox tradition (shown as a quiet marker only).
export const isFastingDay = (jdn) => [3, 5].includes(weekday(jdn))

export function upcomingHolidays(fromJdn, count, lang) {
  const out = []
  for (let j = fromJdn; j < fromJdn + 400 && out.length < count; j++) {
    const name = holidayOn(j, lang)
    if (name) out.push({ jdn: j, name })
  }
  return out
}

export function todayJdn() {
  const n = new Date()
  return gregToJdn(n.getFullYear(), n.getMonth() + 1, n.getDate())
}
