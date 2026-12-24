const datePattern = /^(-?)(\d{1,4})(?:-(\d{2})(?:-(\d{2}))?)?$/

export type ParsedDate = {
  bce: boolean
  year: number
  month?: number
  day?: number
  start: number
  end: number
}

function daysInMonth(astronomicalYear: number, month: number) {
  const leap =
    astronomicalYear % 4 === 0 && (astronomicalYear % 100 !== 0 || astronomicalYear % 400 === 0)
  return [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
}

// Proleptic Gregorian day number. 1 BCE is astronomical year 0, so there is no year 0.
function dayNumber(astronomicalYear: number, month: number, day: number) {
  const year = astronomicalYear - 1
  const before = 365 * year + Math.floor(year / 4) - Math.floor(year / 100) + Math.floor(year / 400)
  let offset = 0
  for (let m = 1; m < month; m++) offset += daysInMonth(astronomicalYear, m)
  return before + offset + day
}

export function parseDate(value: string): ParsedDate | undefined {
  const match = datePattern.exec(value)
  if (!match) return undefined
  const [, sign, yearText, monthText, dayText] = match
  const year = Number(yearText)
  if (!year) return undefined
  const bce = sign === '-'
  const month = monthText ? Number(monthText) : undefined
  const day = dayText ? Number(dayText) : undefined
  const astronomical = bce ? 1 - year : year
  if (month !== undefined) {
    if (month < 1 || month > 12) return undefined
    if (day !== undefined && (day < 1 || day > daysInMonth(astronomical, month))) return undefined
  }
  const endMonth = month ?? 12
  const endDay = day ?? daysInMonth(astronomical, endMonth)
  return {
    bce,
    year,
    month,
    day,
    start: dayNumber(astronomical, month ?? 1, day ?? 1),
    end: dayNumber(astronomical, endMonth, endDay),
  }
}

export function dateKey(value: string): number {
  const parsed = parseDate(value)
  if (!parsed) throw Error('无效日期 ' + value)
  return parsed.start
}

export function formatYear(value: string): string {
  const parsed = parseDate(value)
  return parsed ? (parsed.bce ? '前' : '') + parsed.year : value
}

export function formatDate(value: string): string {
  const parsed = parseDate(value)
  if (!parsed) return value
  let text = (parsed.bce ? '公元前 ' : '') + parsed.year + ' 年'
  if (parsed.month) text += ' ' + parsed.month + ' 月'
  if (parsed.day) text += ' ' + parsed.day + ' 日'
  return text
}

export function validRange(start: string, end?: string) {
  const from = parseDate(start)
  const to = end ? parseDate(end) : undefined
  return !!from && (!end || (!!to && to.end >= from.start))
}
