// read: how an answer reads in plain English, for a screen: as a line, such as a card's or a search
// result's, or with `full` as the full listing shows it. Words for people, not part of the format, which
// assumes no language: a program may word things its own way. It sits apart from format/, and imports
// only the browser entry, from its source here, format/src/browser.ts, since it moves out of this repo
// later. Its few date helpers are its own copies for the same reason.

import { WEEKDAYS, labelOf, type Asked, type DateValue, type Field, type Lists, type NumberValue, type PlaceValue, type PriceValue, type Unit, type Weekday } from '../format/src/browser.ts'

/** The day to read from, as YYYY-MM-DD: today by default, in the program's own zone; and `full` for the full listing, or else a line. */
export type ReadOptions = { today?: string; full?: boolean }

const HOUR = 'hour'
const DAY_MS = 86_400_000
const DAY = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
/** A list as words do it: "a", "a or b", "a, b or c"; and with and. */
const or = (items: string[], word = 'or') => (items.length > 1 ? `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}` : items.join(''))
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value])

/** A value's words: hyphens as spaces and a capital first letter, such as "In person" for in-person. */
export const wordsOf = (value: string) => capital(value.replaceAll('-', ' '))

/** A day's number: days since 1970-01-01, or NaN for text that is not a day that exists. */
const dayNumber = (text: unknown): number => {
  const parts = typeof text === 'string' ? DAY.exec(text) : null
  if (!parts) return NaN
  const [year, month, day] = [Number(parts[1]), Number(parts[2]), Number(parts[3])]
  // setUTCFullYear, unlike Date.UTC, reads a year below 100 as itself.
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date.getTime() / DAY_MS : NaN
}
/** A day number's year, month (1 to 12) and day of the month. */
const dateOf = (n: number) => {
  const date = new Date(n * DAY_MS)
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
}
/** A day number's weekday, 0 for Monday: 1970-01-01 was a Thursday. */
const weekdayOf = (n: number) => (((n + 3) % 7) + 7) % 7
/** Today's number, as the options give it or in the program's own zone. */
const todayOf = (options?: ReadOptions): number => {
  if (options?.today === undefined) {
    const now = new Date()
    const date = new Date(0)
    date.setUTCFullYear(now.getFullYear(), now.getMonth(), now.getDate())
    return date.getTime() / DAY_MS
  }
  const n = dayNumber(options.today)
  if (Number.isNaN(n)) throw new Error(`today is ${JSON.stringify(options.today)}, and takes a day as YYYY-MM-DD`)
  return n
}

const UNIT_WORDS: { [unit in Unit]: [string, string] } = {
  minutes: ['minute', 'minutes'],
  hours: ['hour', 'hours'],
  days: ['day', 'days'],
  years: ['year', 'years'],
  centimetres: ['centimetre', 'centimetres'],
  'square-metres': ['square metre', 'square metres'],
}
/** Decimal text with its thousands grouped, such as 1,300 for 1300. */
const figure = (text: string) => text.replace(/^(-?)([0-9]+)/, (_, sign: string, whole: string) => sign + whole.replace(/\B(?=([0-9]{3})+$)/g, ','))
const readNumber = (v: NumberValue, unit?: Unit): string => {
  const words = unit ? UNIT_WORDS[unit] : undefined
  const withUnit = (text: string, many = true) => (words ? `${figure(text)} ${words[many ? 1 : 0]}` : figure(text))
  if (typeof v === 'string') return withUnit(v, Number(v) !== 1)
  if (v.from !== undefined && v.to !== undefined) return v.from === v.to ? withUnit(v.from, Number(v.from) !== 1) : `${figure(v.from)} to ${withUnit(v.to)}`
  return v.from !== undefined ? `${withUnit(v.from, Number(v.from) !== 1)} or more` : `up to ${withUnit(v.to!, Number(v.to) !== 1)}`
}
/** A currency's formatter, by its code, or null where this runtime knows none. */
const moneyFormats = new Map<string, Intl.NumberFormat | null>()
/** An amount in its currency as people write it, such as $40, €18.50 or MX$1,300: no cents on a whole amount. */
const money = (amount: string, currency: string): string => {
  const decimals = amount.split('.')[1]?.length ?? 0
  const key = `${currency} ${decimals}`
  if (!moneyFormats.has(key)) {
    let format: Intl.NumberFormat | null = null
    try {
      const usual = new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
      const digits = decimals === 0 ? 0 : Math.max(usual, decimals)
      format = new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: decimals === 0 ? 0 : usual, maximumFractionDigits: digits })
    } catch {
      format = null
    }
    moneyFormats.set(key, format)
  }
  const format = moneyFormats.get(key)
  return format ? format.format(Number(amount)) : `${figure(amount)} ${currency}`
}
/** A price as people say it: $40, €18 an hour; and for one spot, €25 each, €30 an hour each. */
const readPrice = (p: PriceValue, each: boolean): string => `${money(p.amount, p.currency)}${p.per === HOUR ? ' an hour' : ''}${each ? ' each' : ''}`
// A place reads as its numbers. A circle is "in or around here", never "inside this line", so it reads as around.
const readPlace = (p: PlaceValue): string => (p.radiusKm === 0 ? `${p.lat}, ${p.lon}` : `Around ${p.lat}, ${p.lon}, ${p.radiusKm} km`)
const readTime = (time: string) => time.replace(/^0(?=[0-9]:)/, '')
const short = (word: string) => word.slice(0, 3)
/**
 * Weekdays as people name a repeat: Every day, Weekdays, Weekends; one or two days in full, Tuesdays and
 * Thursdays; three or more short, Mon, Wed and Fri, those in a row as a run, Mon to Thu.
 */
const readWeekdays = (every: readonly Weekday[]): string => {
  const days = WEEKDAYS.map((_, d) => d).filter((d) => every.includes(WEEKDAYS[d]!))
  const are = (...want: number[]) => days.length === want.length && want.every((d, i) => days[i] === d)
  if (days.length === 7) return 'Every day'
  if (are(0, 1, 2, 3, 4)) return 'Weekdays'
  if (are(5, 6)) return 'Weekends'
  const name = (d: number) => capital(WEEKDAYS[d]!)
  if (days.length <= 2) return or(days.map((d) => `${name(d)}s`), 'and')
  const runs: number[][] = []
  for (const d of days) {
    const last = runs.at(-1)
    if (last && last.at(-1) === d - 1) last.push(d)
    else runs.push([d])
  }
  return or(runs.flatMap((run) => (run.length >= 3 ? [`${short(name(run[0]!))} to ${short(name(run.at(-1)!))}`] : run.map((d) => short(name(d))))), 'and')
}
/**
 * A date as people say it. A line: Sat, Dec 5 at 10:00; Weekends at 10:00; Jun 12 to 18. The full listing:
 * Saturday, December 5 · 10:00 to 13:00; Weekends · 10:00 to 13:00; June 12 to 18. A repeat names its days,
 * and its first day when that is after today, never its end. A year shows only on a day a year or more from today.
 */
const readDate = (v: DateValue, today: number, full: boolean): string => {
  const now = dateOf(today)
  const yearOn = (year: number) => {
    const date = new Date(0)
    date.setUTCFullYear(year, now.month - 1, now.day)
    return date.getTime() / DAY_MS
  }
  const [ahead, behind] = [yearOn(now.year + 1), yearOn(now.year - 1)]
  const far = (n: number) => n >= ahead || n <= behind
  const month = (m: number) => (full ? MONTHS[m - 1]! : short(MONTHS[m - 1]!))
  let days: string
  let from = ''
  if ('on' in v) {
    const n = dayNumber(v.on)
    const { year, month: m, day } = dateOf(n)
    const weekday = capital(WEEKDAYS[weekdayOf(n)]!)
    days = `${full ? weekday : short(weekday)}, ${month(m)} ${day}${far(n) ? `, ${year}` : ''}`
  } else if ('every' in v) {
    days = readWeekdays(v.every)
    // A repeat that has not started says when it does, or a reader takes it for this week.
    if (v.from !== undefined) {
      let first = dayNumber(v.from)
      while (!v.every.includes(WEEKDAYS[weekdayOf(first)]!)) first++
      const { year, month: m, day } = dateOf(first)
      if (first > today) from = ` from ${month(m)} ${day}${far(first) ? `, ${year}` : ''}`
    }
  } else {
    const [f, t] = [dayNumber(v.from), dayNumber(v.to)]
    const [a, b] = [dateOf(f), dateOf(t)]
    const withYear = far(f) || far(t)
    if (withYear && a.year !== b.year) days = `${month(a.month)} ${a.day}, ${a.year} to ${month(b.month)} ${b.day}, ${b.year}`
    else {
      const end = f === t ? '' : a.month === b.month && a.year === b.year ? ` to ${b.day}` : ` to ${month(b.month)} ${b.day}`
      days = `${month(a.month)} ${a.day}${end}${withYear ? `, ${b.year}` : ''}`
    }
  }
  if (v.start === undefined) return `${days}${from}`
  if (!full) return `${days} at ${readTime(v.start)}${from}`
  return `${days} · ${readTime(v.start)}${v.end === undefined ? '' : ` to ${readTime(v.end)}`}${from}`
}


/**
 * How an answer of `field`, one that fits, reads, the zone left out: as a line, or with `full` as the full
 * listing shows it. A price of a field as ask gives it reads each where it is for one spot; a choice from a
 * shared list reads by `lists`, lists.json. Skipping dates that have passed is the reader's.
 */
export function read(field: Field | Asked, value: unknown, lists: Lists, options?: ReadOptions): string {
  const answers = listOf(value)
  if (field.type === 'photo') return answers.length === 1 ? '1 photo' : `${answers.length} photos`
  const today = field.type === 'date' ? todayOf(options) : 0
  const full = options?.full === true
  const parts = answers.map((v, i) => {
    switch (field.type) {
      case 'choice':
        return labelOf(field, v as string, lists, i === 0)
      case 'number':
        return readNumber(v as NumberValue, field.unit)
      case 'price':
        return readPrice(v as PriceValue, 'each' in field && field.each === true)
      case 'place':
        return readPlace(v as PlaceValue)
      case 'date':
        return readDate(v as DateValue, today, full)
      default:
        return v as string
    }
  })
  // Answers join as words do, a, b and c, unless one's words hold a comma or "and": then semicolons.
  const said = ['price', 'place', 'date'].includes(field.type) || parts.some((part) => /, | and /.test(part)) ? parts.join('; ') : or(parts, 'and')
  return field.type === 'number' ? capital(said) : said
}
