// The categories from their files, given as data, and four answers (format/README.md says each one):
//   1. checkEntry: does this entry fit?
//   2. match: do these two answers of one field match?
//   3. read: how does this answer read, in plain English? A helper, not part of the standard.
//   4. ask: what does this category ask this role?
// And one that needs no category, checkConnect: is this message a connect message?
// Both entries use it: index.ts reads the files from a checkout, browser.ts takes them from a page. It
// imports nothing and makes no code from strings, so it runs where a content security policy forbids
// eval. Time zones are read through Intl, which every runtime has.

/** The eight types: the questions any listing can answer. A field is one type with a name. */
export const FIELD_TYPES = ['text', 'choice', 'number', 'price', 'place', 'date', 'photo', 'link'] as const
export type FieldType = (typeof FIELD_TYPES)[number]

/** The units a number field may name: measures a program could convert. A count names none. */
export const UNITS = ['minutes', 'hours', 'days', 'years', 'centimetres', 'square-metres'] as const
export type Unit = (typeof UNITS)[number]

export const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const
export type Weekday = (typeof WEEKDAYS)[number]

/** The ways a date's input may open: days, which an app may offer to repeat each week, or from one day to another. */
export const WAYS = ['day', 'from-to'] as const
export type Way = (typeof WAYS)[number]

/** Where an input opens: a place's size, a date's way and whether it asks clock times, a number as a range, and a price per hour. */
export type Start = { radiusKm?: number; way?: Way; hours?: boolean; range?: boolean; per?: typeof HOUR }
/** The words a field asks with, for every role or for one. */
export type Words = { label?: string; question?: string; hint?: string; start?: Start }
/** A field's suggestions: how to ask for it. Never checked against an entry; any program may ignore them. */
export type Ask = Words & {
  as?: { [role: string]: Words }
  long?: true
  labels?: { [value: string]: string }
}

/** A field: one type with a name. Every key but ask is a rule, checked against each entry. */
export type Field = {
  type: FieldType
  /** A list of answers: from every role, or only from the roles it names. */
  several?: true | string[]
  roles?: string[]
  when?: { [field: string]: string[] }
  /** For a choice: its own list, or the name of a shared list in lists.json. */
  values?: string[] | string
  unit?: Unit
  /** For a price: it may be per hour. Left out: always for the whole deal. */
  hourly?: true
  ask?: Ask
}
export type Fields = { [name: string]: Field }
export type Role = { role: string; listings: 'offers' | 'requests' }
/**
 * Live: needs no payment between people yet, is polished, and from now on only grows, on its rules.
 * Beta: works, at your own risk, and may still change in any way. A category goes from beta to live, never back.
 */
export type Status = 'live' | 'beta'
/** A category file, categories/<name>.json, as format/category.schema.json defines it. */
export type Category = {
  name: string
  summary: string
  description?: string
  status: Status
  icon?: string
  number: number
  roles: Role[]
  listing: Fields
  preview?: string[]
  review?: Fields
}
/**
 * People's label: one word, no role and no slash, so no category's label, `<category>/<role>`, is ever it.
 * People is each person's one profile in no category, where they connect with people they know: trust is
 * about a person, not a role, so it lives here. It holds connections, vouches and reports, and nothing else.
 */
export const PEOPLE = 'people'
/** People as the directory holds it: its name and its words. */
export type People = { name: typeof PEOPLE; summary: string; description: string }
/** directory.json: People, and every category, with what a list of categories shows. */
export type Directory = { people: People; categories: Array<Pick<Category, 'name' | 'summary' | 'description' | 'status' | 'icon' | 'number' | 'roles'>> }
/** lists.json: each shared list by name, each value with its English words. */
export type Lists = { [list: string]: { [value: string]: string } }
/**
 * The files the categories are read from: directory.json, labels.json, lists.json, and each category
 * file the directory lists.
 */
export type Files = { directory: Directory; labels: string[]; lists: Lists; categories: Category[] }

const KINDS = ['listing', 'review', 'vouch', 'report', 'connection'] as const
/** The kinds of entry, each at `<kind>/<id>` in a profile's folder. */
export type Kind = (typeof KINDS)[number]
/** The kinds that fit only in a category profile, each with why. */
const CATEGORY_ONLY: { [kind in Kind]?: string } = {
  listing: 'a listing fits only in a category profile: it offers or requests as a role in a category',
  review: 'a review fits only in a category profile: ratings stay in a category, and are about skill',
}
/** The kinds that fit only in People, each with why. */
const PEOPLE_ONLY: { [kind in Kind]?: string } = {
  vouch: 'a vouch fits only in People: trust is about a person, not a role in a category',
  connection: 'a connection fits only in People: trust is about a person, not a role in a category',
}

/** The name a review or a report carries its handshake by: never a field, so no form asks it, and no category's review field takes it. */
export const HANDSHAKE = 'handshake'
const HANDSHAKEN: readonly Kind[] = ['review', 'report']
/** A tap's body: the one spelling that says a message is a handshake, and nothing more. */
export const TAP_BODY = { handshake: true } as const
/**
 * A tap: one message as the standard signs one (folders/README.md, The inbox), from one side of a deal to
 * the other, signed by its sender's own main key, so it names no access key, and kept exactly as signed. Its
 * time is its sender's own word.
 */
export type Tap = { from: string; to: string; host?: string; time: number; body: typeof TAP_BODY; sig: string }
/** A connect message's body: the one spelling that says a message asks to connect; beside it, if wanted, name and proof. */
export const CONNECT_BODY = { connect: true } as const
/**
 * A connect message: one message as the standard signs one, from one People profile to another, signed by
 * its sender's own main key, so it names no access key, and never published. Its name is what the sender
 * asks to be called, only their word; its proof a facts proof as the standard writes one in JSON, made from
 * the sender's People profile for the receiver. Once each has sent the other one, each app writes its own
 * connection.
 */
export type ConnectMessage = {
  from: string
  to: string
  host?: string
  time: number
  body: typeof CONNECT_BODY & { name?: string; proof?: { label: typeof PEOPLE; profile: string; to: string; [key: string]: unknown } }
  sig: string
}
/** The keys of a tap and of a connect message: a message as the standard signs one, with no access key and no files. */
const MESSAGE_KEYS = ['from', 'to', 'host', 'time', 'body', 'sig']
const CONNECT_KEYS = ['connect', 'name', 'proof']

// How each type is written, for TypeScript programs.
/** One number as decimal text, or from one to another, either end left out for no limit. */
export type NumberValue = string | { from?: string; to?: string }
/** A price: one amount, for the whole deal, or per hour where its field is hourly. In a listing that may hold spots, for one spot. */
export type PriceValue = { amount: string; currency: string; per?: typeof HOUR }
/** The one thing a price may be per: only an hour compares across sellers. */
const HOUR = 'hour'
export type PlaceValue = { lat: string; lon: string; radiusKm: number }
/** A date answer: one day, weekdays every week, or from one day to another; with hours if wanted. */
export type DateValue = ({ on: string } | { every: Weekday[]; from?: string; to?: string } | { from: string; to: string }) & {
  start?: string
  end?: string
  zone?: string
}
/** The listing field the format knows by name for capacity: how many places an offer has, or how many people a request is for. */
const SPOTS = 'spots'

/**
 * The fields each kind holds in every category, beyond its category's: a listing's title and contact, and
 * what every review, vouch, report and connection holds. A category adds fields to its reviews only, and
 * never lists title or contact.
 */
export const SHARED: { [kind in Kind]: Fields } = {
  listing: {
    title: {
      type: 'text',
      ask: { label: 'Title', question: 'What is it, in a few words?', hint: "What someone would search for, such as Levi's 501 jeans or Tennis for beginners." },
    },
    contact: {
      type: 'text',
      ask: { label: 'Contact', question: 'How can people reach you outside Forest?', hint: 'A phone, a handle or an email. Anyone can read it, and the same contact on two profiles links them.' },
    },
  },
  review: {
    subject: { type: 'text', ask: { label: 'About', question: 'Which profile is it about?' } },
    listing: { type: 'text', ask: { label: 'Listing', question: 'Which listing was the deal?' } },
    score: { type: 'number', ask: { label: 'Score', question: 'How did it go, from 1 to 10?' } },
    text: { type: 'text', ask: { label: 'Review', question: 'What would you tell others?', long: true } },
  },
  vouch: {
    subject: { type: 'text', ask: { label: 'About', question: 'Which profile is it about?' } },
    text: { type: 'text', ask: { label: 'Vouch', question: 'How do you know they are real and honest?', long: true } },
  },
  report: {
    subject: { type: 'text', ask: { label: 'About', question: 'Which profile is it about?' } },
    text: { type: 'text', ask: { label: 'Report', question: 'What is fake or a scam about it?', long: true } },
  },
  connection: {
    subject: { type: 'text', ask: { label: 'Person', question: 'Who do you know?' } },
  },
}

/**
 * A title or a connect message's name, each shown whole, on a card, in a message, in search or beside a
 * person: one line, not only spaces, of at most 60 characters, counted as characters, not code units, by
 * the u flag.
 */
const LINE = { fits: /^(?=[^\r\n]*\S)[^\r\n]{1,60}$/u, takes: 'one line of at most 60 characters' }
/** Spots: one whole number from 0. */
const SPOTS_FITS = /^(0|[1-9][0-9]*)$/
const SPOTS_TAKES = 'one whole number from 0 as decimal text, such as "4", where "0" is full'
/** What a name the format knows takes beyond its type, by kind. */
const MEANS: { [kind in Kind]?: { [name: string]: { fits: RegExp; takes: string } } } = {
  listing: {
    title: LINE,
    [SPOTS]: { fits: SPOTS_FITS, takes: SPOTS_TAKES },
  },
  review: {
    score: { fits: /^(10(\.0)?|[1-9](\.[0-9])?)$/, takes: 'one number from "1" to "10" with at most one decimal, such as "8.5"' },
    listing: { fits: /^[^/]+\/listing\/[^/]+$/, takes: "a listing's address, <profile address>/listing/<id>" },
  },
}
/** What `key` takes beyond its type in a `kind` entry, when it is a name the format knows. */
const meansOf = (kind: Kind, key: string) => {
  const names = MEANS[kind]
  return names && Object.hasOwn(names, key) ? names[key] : undefined
}

/**
 * The names of a category's listing fields that matter first, after title and description, most needed
 * first: its preview, or else price, then its place fields, of those it has.
 */
export function previewOf(category: Category): string[] {
  const { listing } = category
  return category.preview ?? [...['price'].filter((name) => Object.hasOwn(listing, name)), ...Object.keys(listing).filter((name) => listing[name]!.type === 'place')]
}

/** A field as the category asks it of one role, every fallback applied: question 4's answer. */
export type Asked = Field & {
  name: string
  /** Two or three words for showing a value and for a filter: the role's label, or else the field's, or else its name in words. */
  label: string
  /** The role's question, or else the field's, or else its label. */
  question: string
  hint?: string
  /** Where the input opens, for a place, a date, a number and a price: the role's over the field's, over the type's own, key by key. */
  start?: Start
  /** For a price in a listing by a role spots is for: the price is for one spot, and read says each. */
  each?: true
  /** For a choice: each value, with how it reads. */
  choices?: Array<{ value: string; label: string }>
  /** How an answer is written, in plain words, as checkEntry says it. */
  takes: string
}
/** A field with its name, as ask gives it and as match takes it. */
export type Named = Field & { name: string }
/**
 * The day to read from, as YYYY-MM-DD: today by default, in the program's own zone; and for read, `full` for
 * the full listing, or else a line, such as a card's or a search result's.
 */
export type Options = { today?: string; full?: boolean }

export type Categories = {
  /** directory.json, as the checkout holds it. */
  directory: Directory
  /**
   * labels.json, as the checkout holds it: every label there has ever been, people first, then each
   * `<category>/<role>` in the order added, those of categories renamed or gone included. It only grows.
   */
  labels: string[]
  /** lists.json, as the checkout holds it. */
  lists: Lists
  /** A category's file, or undefined when the directory lists no such category. */
  category(name: string): Category | undefined
  /** Why `body` does not fit as a `kind` entry in People, PEOPLE, or null when it fits. */
  checkEntry(people: typeof PEOPLE, kind: string, body: unknown): string | null
  /**
   * Why `body` does not fit as a `kind` entry by a `role` profile in `category`: the first field that
   * does not, in plain words, or null when it fits. `aboutRole` is, for a review, the role of the
   * profile it is about: a review field kept for some roles is checked against it, and not checked
   * when it is left out. A review or a report may carry a handshake, which is checked last.
   */
  checkEntry(category: string, role: string, kind: string, body: unknown, aboutRole?: string): string | null
  /** The fields People, PEOPLE, asks in a `kind` entry, as for a category. Throws on a kind that does not fit there. */
  ask(people: typeof PEOPLE, kind: string): Asked[]
  /**
   * The fields `category` asks a `role` profile in a `kind` entry, in order, each with its type, its
   * rules and its words, fallbacks applied. For a review, `aboutRole` is the role of the profile it is
   * about, which picks its fields and words. Never a handshake, which the app attaches. Throws on a
   * category, role or kind that is not one, or a kind that does not fit in a category profile.
   */
  ask(category: string, role: string, kind?: string, aboutRole?: string): Asked[]
  /**
   * Whether two answers of `field`, ones that fit, match, as format/README.md says for each type. `field` holds its
   * name, as ask gives it, since spots is known by its name; without one, match throws. `a` is the offer's and `b`
   * the request's, for a price and for spots. An answer left out matches anything. It compares one field: how
   * fields combine is each index's choice.
   */
  match(field: Named, a: unknown, b: unknown, options?: Options): boolean
  /**
   * How an answer of `field`, one that fits, reads in plain English, the zone left out: as a line, or with
   * `full` as the full listing shows it. A price of a field as ask gives it reads each where it is for one spot.
   * A helper, not part of the standard: a program may word things its own way.
   */
  read(field: Field | Asked, value: unknown, options?: Options): string
}

const isObject = (v: unknown): v is { [key: string]: unknown } => typeof v === 'object' && v !== null && !Array.isArray(v)
const has = (v: { [key: string]: unknown }, key: string) => Object.hasOwn(v, key)
/** Whether an object holds only these keys. */
const only = (v: { [key: string]: unknown }, keys: readonly string[]) => Object.keys(v).every((key) => keys.includes(key))
/** A list as words do it: "a", "a or b", "a, b or c"; and with and. */
const or = (items: string[], word = 'or') => (items.length > 1 ? `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}` : items.join(''))
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** A value's words: hyphens as spaces and a capital first letter, such as "In person" for in-person. */
export const wordsOf = (value: string) => capital(value.replaceAll('-', ' '))
/** A field's name in words, such as "Foot length" for footLength. */
export const nameWords = (name: string) => capital(name.replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase())

/** A field's answers as a list: one answer is never a list, so a list is several. */
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value])
/** A field as one role writes it: several when it names that role, or every role; with no role, as it is. */
const forRole = (field: Field, role: string | undefined): Field => {
  if (!Array.isArray(field.several) || role === undefined) return field
  const { several, ...rest } = field
  return several.includes(role) ? { ...rest, several: true } : rest
}

/** Whether two values are the same: lists item by item, objects key by key. */
const equal = (a: unknown, b: unknown): boolean => {
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((item, i) => equal(item, b[i]))
  if (isObject(a)) {
    const keys = Object.keys(a)
    return isObject(b) && keys.length === Object.keys(b).length && keys.every((key) => has(b, key) && equal(a[key], b[key]))
  }
  return a === b
}
/** Whether no two items are the same. */
const distinct = (items: unknown[]): boolean => items.every((item, i) => items.findIndex((other) => equal(other, item)) === i)

// The types, as each is written.

const DECIMAL = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/
const AMOUNT = /^(0|[1-9][0-9]*)(\.[0-9]+)?$/
const CURRENCY = /^[A-Z]{3}$/
const LAT = /^-?(90(\.0+)?|[1-8]?[0-9](\.[0-9]+)?)$/
const LON = /^-?(180(\.0+)?|(1[0-7][0-9]|[1-9]?[0-9])(\.[0-9]+)?)$/
const SHA256 = /^[0-9a-f]{64}$/
const LINK = /^https?:\/\/[^\s/?#]+([/?#]\S*)?$/
const DAY = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/
const TIME = /^([01][0-9]|2[0-3]):([0-5][0-9])$/
const ZONE = /^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAY_MS = 86_400_000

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
/** A time of day's minutes since midnight. */
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** Today's number, as the options give it or in the program's own zone. */
const todayOf = (options?: Options): number => {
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

const formats = new Map<string, Intl.DateTimeFormat | null>()
/** A formatter that gives the wall clock in `zone`, or null for a zone this runtime does not know. */
const clock = (zone: string): Intl.DateTimeFormat | null => {
  if (!formats.has(zone)) {
    let format: Intl.DateTimeFormat | null = null
    try {
      format = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    } catch {
      format = null
    }
    formats.set(zone, format)
  }
  return formats.get(zone)!
}
/** Whether a zone is a name, never an offset, that this runtime's time zone database knows. */
const isZone = (zone: unknown): zone is string => typeof zone === 'string' && ZONE.test(zone) && clock(zone) !== null
/** How many minutes `zone` is ahead of UTC at the moment `at`, in milliseconds since 1970 in UTC. */
const offsetAt = (zone: string, at: number): number => {
  const parts: { [type: string]: number } = {}
  for (const part of clock(zone)!.formatToParts(new Date(at))) parts[part.type] = Number(part.value)
  const date = new Date(0)
  date.setUTCFullYear(parts.year!, parts.month! - 1, parts.day!)
  date.setUTCHours(parts.hour!, parts.minute!, parts.second!)
  return Math.round((date.getTime() - Math.floor(at / 1000) * 1000) / 60_000)
}
/**
 * The real moment a wall clock in `zone` shows `minutes` into day `n`. In an hour the clocks skip, the
 * time the clock would show with the offset before; in one they repeat, the first.
 */
const moment = (zone: string, n: number, minutes: number): number => {
  const local = n * DAY_MS + minutes * 60_000
  const before = offsetAt(zone, local - 12 * 3_600_000)
  const after = offsetAt(zone, local + 12 * 3_600_000)
  const fits = [before, after].filter((offset) => offsetAt(zone, local - offset * 60_000) === offset)
  return local - (fits.length ? Math.max(...fits) : before) * 60_000
}

/** One answer of a field, as its type writes it. */
const fitsOne = (field: Field, v: unknown, lists: Lists): boolean => {
  switch (field.type) {
    case 'text':
      return typeof v === 'string'
    case 'choice':
      return typeof v === 'string' && valuesOf(field, lists).includes(v)
    case 'number':
      return isNumber(v)
    case 'price':
      return (
        isObject(v) &&
        only(v, ['amount', 'currency', 'per']) &&
        typeof v.amount === 'string' &&
        AMOUNT.test(v.amount) &&
        typeof v.currency === 'string' &&
        CURRENCY.test(v.currency) &&
        (!has(v, 'per') || (field.hourly === true && v.per === HOUR))
      )
    case 'place':
      return isPlace(v)
    case 'date':
      return isDate(v)
    case 'photo':
      return typeof v === 'string' && SHA256.test(v)
    case 'link':
      return typeof v === 'string' && LINK.test(v)
  }
}
const isNumber = (v: unknown): boolean => {
  if (typeof v === 'string') return DECIMAL.test(v)
  if (!isObject(v) || !only(v, ['from', 'to']) || !(has(v, 'from') || has(v, 'to'))) return false
  if (![v.from, v.to].every((end) => end === undefined || (typeof end === 'string' && DECIMAL.test(end)))) return false
  return !(Number(v.from) > Number(v.to))
}
const isPlace = (v: unknown): boolean =>
  isObject(v) &&
  only(v, ['lat', 'lon', 'radiusKm']) &&
  typeof v.lat === 'string' &&
  LAT.test(v.lat) &&
  typeof v.lon === 'string' &&
  LON.test(v.lon) &&
  Number.isInteger(v.radiusKm) &&
  (v.radiusKm as number) >= 0
const isDate = (v: unknown): boolean => {
  if (!isObject(v) || !only(v, ['on', 'from', 'to', 'every', 'start', 'end', 'zone'])) return false
  // The days: one day; weekdays every week, from and to a day if wanted; or from one day to another, both ends held.
  if (has(v, 'on')) {
    if (has(v, 'from') || has(v, 'to') || has(v, 'every') || Number.isNaN(dayNumber(v.on))) return false
  } else {
    const every = has(v, 'every')
    if (every && !(Array.isArray(v.every) && v.every.length > 0 && distinct(v.every) && v.every.every((d) => (WEEKDAYS as readonly unknown[]).includes(d)))) return false
    const [from, to] = [every && !has(v, 'from') ? -Infinity : dayNumber(v.from), every && !has(v, 'to') ? Infinity : dayNumber(v.to)]
    if (Number.isNaN(from) || Number.isNaN(to) || from > to) return false
  }
  // The hours: a start, or a start and an end, with the zone they are in; or none.
  if (!has(v, 'start')) return !has(v, 'end') && !has(v, 'zone')
  if (typeof v.start !== 'string' || !TIME.test(v.start) || !isZone(v.zone)) return false
  return !has(v, 'end') || (typeof v.end === 'string' && TIME.test(v.end) && v.end !== v.start)
}

/** A choice's values: its own list, or the shared list it names, in `lists`, lists.json. */
export const valuesOf = (field: Field, lists: Lists): string[] =>
  typeof field.values === 'string' ? Object.keys(Object.hasOwn(lists, field.values) ? lists[field.values]! : {}) : (field.values ?? [])
/**
 * How a choice's value reads: the field's label for it, or else its list's, or else its words, each
 * written as it reads inside a sentence, such as food banks, Spanish or XL; with a capital when it is
 * `first` in a list or alone, so a picker never shows a lower-case label.
 */
export const labelOf = (field: Field, value: string, lists: Lists, first = true): string => {
  const labels = field.ask?.labels
  const list = typeof field.values === 'string' && Object.hasOwn(lists, field.values) ? lists[field.values]! : undefined
  const words = labels && Object.hasOwn(labels, value) ? labels[value]! : list && Object.hasOwn(list, value) ? list[value]! : value.replaceAll('-', ' ')
  return first ? capital(words) : words
}

/** How a field's answer is written: a known name's own words when it has them, such as score's, or else its type's. */
const takesOf = (kind: Kind, key: string, field: Field, each: boolean): string => meansOf(kind, key)?.takes ?? takes(field, each)

/** How a field's answer is written, in words; a price for one spot when `each` says it is. */
const takes = (field: Field, each = false): string => {
  const one = (() => {
    switch (field.type) {
      case 'text':
        return 'text'
      case 'choice':
        return typeof field.values === 'string' ? `one of the values in the ${field.values} list` : `one of ${(field.values ?? []).join(', ')}`
      case 'number':
        return 'a number as decimal text, such as "2.5", or { from, to }: two such numbers, from no more than to, either left out for no limit that way'
      case 'price': {
        const what = field.hourly
          ? `{ amount, currency, per }: amount as decimal text, currency a code such as USD, and per "${HOUR}" for a price per hour, or left out for the whole deal`
          : '{ amount, currency }: amount as decimal text and currency a code such as USD, for the whole deal'
        return each ? `${what}; the amount is for one spot` : what
      }
      case 'place':
        return '{ lat, lon, radiusKm }: lat and lon as decimal text, and radiusKm in whole kilometres'
      case 'date':
        return '{ on }, { every, from, to } with from and to if wanted, or { from, to }: days as YYYY-MM-DD, from no later than to, every a list of weekdays, monday to sunday, all seven for hours on any day; and, if wanted, start, and end if wanted, as HH:MM, end not the same as start, with zone, a time zone by name such as Europe/Madrid'
      case 'photo':
        return 'the SHA-256 of one of the files the body lists in files, in lowercase hex'
      case 'link':
        return 'a web address, starting with https:// or http://'
    }
  })()
  const list = `a list of one or more, each different, each ${one}`
  if (Array.isArray(field.several)) return `from ${or(field.several)}, ${list}; from any other role, ${one}`
  return field.several ? list : one
}

/** What a tap and a connect message each are, in words: a message as the standard signs one. */
const MESSAGE_TAKES = 'a message as the standard signs one: { from, to, time, body, sig }, and host if wanted; from, to, sig and host as text, time whole milliseconds since 1970'
/**
 * Whether `v` holds a message's keys, and no access key or files, as a tap and a connect message do: from,
 * to, sig and host as text, time whole milliseconds since 1970. Its body is each one's own to check.
 */
const isMessage = (v: unknown): v is Omit<Tap, 'body'> & { body: unknown } =>
  isObject(v) &&
  only(v, MESSAGE_KEYS) &&
  [v.from, v.to, v.sig, ...(has(v, 'host') ? [v.host] : [])].every((text) => typeof text === 'string') &&
  Number.isSafeInteger(v.time) &&
  (v.time as number) >= 0

/**
 * Why `value` is no handshake for an entry about `subject`, or null when it is one, as far as needs no
 * signature: two taps, each the other's mirror, one of them to the subject, neither naming an access key,
 * each body the tap's, dated within one day of each other. Whether each signature holds, and whether the
 * writer is the other side, are each index's.
 */
const handshakeWrong = (value: unknown, subject: unknown): string | null => {
  if (!Array.isArray(value) || value.length !== 2) return `${HANDSHAKE} takes two taps, one each way between the writer and the subject`
  for (const tap of value) {
    if (isObject(tap) && has(tap, 'key')) return `${HANDSHAKE}'s taps name no access key: each is signed by its sender's own main key`
    if (!isMessage(tap)) return `${HANDSHAKE}'s taps are each ${MESSAGE_TAKES}`
    if (!equal(tap.body, TAP_BODY)) return `${HANDSHAKE}'s taps each hold the body { "handshake": true }, and nothing else`
  }
  const [a, b] = value as [Tap, Tap]
  if (a.from === a.to || a.from !== b.to || a.to !== b.from) return `${HANDSHAKE}'s taps go one each way between two profiles: each one's from is the other's to`
  if (a.to !== subject && b.to !== subject) return `${HANDSHAKE}'s taps are one to the subject and one from it`
  if (Math.abs(a.time - b.time) > DAY_MS) return `${HANDSHAKE}'s taps are dated within one day of each other`
  return null
}

/**
 * Why `message` is no connect message, or null when it is one, as far as needs no signature: a message as
 * the standard signs one, by its sender's own main key, from one profile to another; its body
 * CONNECT_BODY, and if wanted a name, one line of at most 60 characters, and a proof, an object made from
 * the sender's People profile for the receiver, by its label, profile and to. Whether the signature holds,
 * whether both profiles are People, and the proof itself, by the standard's checkFacts and by what its
 * verifier says of its facts, are each app's.
 */
export function checkConnect(message: unknown): string | null {
  if (isObject(message) && has(message, 'key')) return "a connect message names no access key: it is signed by its sender's own main key"
  if (!isMessage(message)) return `a connect message is ${MESSAGE_TAKES}`
  if (message.from === message.to) return 'a connect message goes from one profile to another'
  const { body } = message
  if (!isObject(body) || body.connect !== true || !only(body, CONNECT_KEYS)) return 'a connect message\'s body holds "connect": true, and if wanted name and proof, and nothing else'
  if (has(body, 'name') && (typeof body.name !== 'string' || !LINE.fits.test(body.name))) return `name takes ${LINE.takes}`
  if (!has(body, 'proof')) return null
  const { proof } = body
  if (!isObject(proof)) return 'proof takes a facts proof, as the standard writes one in JSON'
  if (proof.label !== PEOPLE || proof.profile !== message.from) return "proof is shown from the sender's People profile: its label is people, and its profile the message's from"
  if (proof.to !== message.to) return "proof is made for the receiver: its to is the message's to"
  return null
}

// Question 2: do two answers match?

const EARTH_KM = 6371.0088
const radians = (degrees: string) => (Number(degrees) * Math.PI) / 180
/** Whether two places meet: two circles that touch. */
const placesMeet = (a: PlaceValue, b: PlaceValue): boolean => {
  const [lat1, lat2] = [radians(a.lat), radians(b.lat)]
  const h = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((radians(b.lon) - radians(a.lon)) / 2) ** 2
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h))) <= a.radiusKm + b.radiusKm
}
/** Whether two number answers overlap, a missing end limiting nothing. */
const numbersMeet = (a: NumberValue, b: NumberValue): boolean => {
  const span = (v: NumberValue) => (typeof v === 'string' ? [Number(v), Number(v)] : [v.from === undefined ? -Infinity : Number(v.from), v.to === undefined ? Infinity : Number(v.to)])
  const [[a1, a2], [b1, b2]] = [span(a), span(b)]
  return a1! <= b2! && b1! <= a2!
}

/** A date answer's first and last day numbers, an end left out as no limit. */
const daysOf = (v: DateValue): [number, number] =>
  'on' in v ? [dayNumber(v.on), dayNumber(v.on)] : [v.from === undefined ? -Infinity : dayNumber(v.from), v.to === undefined ? Infinity : dayNumber(v.to)]
/** A span of real time, [from, to) in milliseconds since 1970 in UTC; a start alone, from equal to to. */
type Span = [number, number]
/**
 * An answer's spans of real time on each of its days from day `first` to day `last`. With hours, each
 * day from its start, to its end, the next day when the end is before the start, or that moment alone;
 * with none, the whole day, in `zone` when given, else as plain days.
 */
const spansOf = (v: DateValue, first: number, last: number, zone: string | undefined): Span[] => {
  const [lo, hi] = daysOf(v)
  const spans: Span[] = []
  for (let n = Math.max(first, lo); n <= Math.min(last, hi); n++) {
    if ('every' in v && !v.every.includes(WEEKDAYS[weekdayOf(n)]!)) continue
    if (v.start !== undefined) {
      const start = moment(v.zone!, n, minutesOf(v.start))
      const end = v.end === undefined ? start : moment(v.zone!, v.end < v.start ? n + 1 : n, minutesOf(v.end))
      spans.push([start, end])
    } else {
      spans.push(zone === undefined ? [n * DAY_MS, (n + 1) * DAY_MS] : [moment(zone, n, 0), moment(zone, n + 1, 0)])
    }
  }
  return spans
}
/** Whether two spans share a moment: a start alone inside the other, or the same start alone. */
const overlap = ([a1, a2]: Span, [b1, b2]: Span): boolean => {
  if (a1 === a2 && b1 === b2) return a1 === b1
  if (a1 === a2) return b1 <= a1 && a1 < b2
  if (b1 === b2) return a1 <= b1 && b1 < a2
  return Math.max(a1, b1) < Math.min(a2, b2)
}
/**
 * Whether two date answers share a real moment. Each is turned into spans of real time through its zone;
 * an answer with no hours has no zone, and its days are read in the other's. Over the days both may hold,
 * with two on each side for zones and hours past midnight, each day is compared; when those days are more
 * than three weeks, or endless, the week of `today` among them stands for all.
 */
const datesMeet = (a: DateValue, b: DateValue, today: number): boolean => {
  const [[a1, a2], [b1, b2]] = [daysOf(a), daysOf(b)]
  const [lo, hi] = [Math.max(a1, b1), Math.min(a2, b2)]
  if (lo - hi > 4) return false
  let [first, last] = [lo - 2, hi + 2]
  if (!(hi - lo <= 21)) {
    let monday = Math.max(today - weekdayOf(today), lo)
    if (monday + 6 > hi) monday = hi - 6
    ;[first, last] = [monday - 2, monday + 8]
  }
  const [zoneA, zoneB] = [a.zone ?? b.zone, b.zone ?? a.zone]
  const spansB = spansOf(b, first, last, zoneB)
  return spansOf(a, first, last, zoneA).some((span) => spansB.some((other) => overlap(span, other)))
}

// Question 3: how does an answer read?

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

// Question 4: what does a category ask a role? Each type's own start, where its input opens.
// A price opens as a total, for the whole deal.
const OWN_START: { [type in FieldType]?: Start } = { place: { radiusKm: 5 }, date: { way: 'day', hours: false }, number: { range: false }, price: {} }

/** The categories in `files`. */
export function fromFiles({ directory, labels, lists, categories: given }: Files): Categories {
  const byName = new Map(given.map((category) => [category.name, category]))
  const categories = new Map(
    directory.categories.map(({ name }) => {
      const category = byName.get(name)
      if (!category) throw new Error(`the directory lists ${name}, but no categories/${name}.json was given`)
      return [name, category]
    }),
  )
  /** A kind's fields in a category, its own and the shared ones, in the order a form asks them; in People, the shared ones. */
  const fieldsOf = (category: Category | undefined, kind: Kind): Fields =>
    category === undefined ? SHARED[kind] : kind === 'listing' ? { ...category.listing, ...SHARED.listing } : kind === 'review' ? { ...SHARED.review, ...category.review } : SHARED[kind]
  /**
   * Why the category, the role, the kind and the role reviewed are not ones, or the kind does not fit in
   * that profile, or null when each is and it does. People, PEOPLE, has no role.
   */
  const named = (name: string, role: string, kind: string, aboutRole?: string): string | null => {
    const isKind = (KINDS as readonly string[]).includes(kind)
    const notKind = `${kind} is not a kind of entry: the kinds are ${or([...KINDS], 'and')}`
    if (name === PEOPLE) return !isKind ? notKind : (CATEGORY_ONLY[kind as Kind] ?? null)
    const category = categories.get(name)
    if (!category) return `${name} is not a category in the directory`
    const roles = category.roles.map((r) => r.role)
    if (!roles.includes(role)) return `${role} is not a role in ${name}: its roles are ${roles.join(', ')}`
    if (!isKind) return notKind
    if (PEOPLE_ONLY[kind as Kind]) return PEOPLE_ONLY[kind as Kind]!
    if (aboutRole !== undefined && !roles.includes(aboutRole)) return `${aboutRole} is not a role in ${name}: its roles are ${roles.join(', ')}`
    return null
  }
  /** Whether a listing by `role` may hold spots, and so its price is for one spot. */
  const holdsSpots = (category: Category, role: string): boolean => {
    const spots = Object.hasOwn(category.listing, SPOTS) ? category.listing[SPOTS] : undefined
    return spots !== undefined && (!spots.roles || spots.roles.includes(role))
  }

  return {
    directory,
    labels,
    lists,
    category: (name) => categories.get(name),

    // People is named alone, (PEOPLE, kind, body), a category profile by its category and role.
    checkEntry(first: string, second: string, third: unknown, fourth?: unknown, fifth?: string) {
      const [name, role, kind, body, aboutRole] = first === PEOPLE ? [first, '', second, third, undefined] : [first, second, third as string, fourth, fifth]
      const wrong = named(name, role, kind, aboutRole)
      if (wrong) return wrong
      const category = categories.get(name)
      if (!isObject(body)) return `a ${kind} is an object of its fields`
      if (kind !== 'listing' && !has(body, 'subject')) return `a ${kind} names its subject: the address of the profile it is about`
      const fields = fieldsOf(category, kind as Kind)
      const each = kind === 'listing' && holdsSpots(category!, role)
      const files = Array.isArray(body.files) ? body.files.map((file: unknown) => (isObject(file) ? file.sha256 : undefined)) : []
      const carries = HANDSHAKEN.includes(kind as Kind) && has(body, HANDSHAKE)
      for (const [key, value] of Object.entries(body)) {
        if (key === 'files' || (key === HANDSHAKE && carries)) continue
        if (!has(fields, key)) return `a ${kind} in ${category ? name : 'People'} has no field ${key}`
        const is = kind === 'listing' ? role : aboutRole
        // With no role to go by, a field several only for some roles takes one answer or a list.
        const own = fields[key]!
        const field = is === undefined && Array.isArray(own.several) ? forRole(own, Array.isArray(value) ? own.several[0] : '') : forRole(own, is)
        if (field.roles && is !== undefined && !field.roles.includes(is)) {
          return `${key} is for ${kind === 'listing' ? 'listings by' : `${kind}s of`} ${field.roles.join(' or ')}`
        }
        // when: each field it names holds one of its values; a field with several, any of them.
        const when = Object.entries(field.when ?? {})
        const applies = when.every(([other, values]) => {
          const held = has(body, other) ? body[other] : undefined
          return listOf(held).some((v) => values.includes(v as string))
        })
        if (!applies) return `${key} is only for a ${kind} whose ${when.map(([other, values]) => `${other} is ${or(values)}`).join(', and whose ')}`
        // A name the format knows, such as score or spots, takes only what it says.
        const means = meansOf(kind as Kind, key)
        if (means) {
          if (typeof value !== 'string' || !means.fits.test(value)) return `${key} takes ${means.takes}`
          continue
        }
        const answers = field.several === true ? value : [value]
        if (!Array.isArray(answers) || answers.length === 0 || !distinct(answers) || !answers.every((v) => fitsOne(field, v, lists))) return `${key} takes ${takes(field, each)}`
        if (field.type === 'photo' && !answers.every((sha256) => files.includes(sha256))) return `${key} names a file the body's files do not list`
      }
      return carries ? handshakeWrong(body[HANDSHAKE], body.subject) : null
    },

    // As checkEntry: (PEOPLE, kind), or a category and a role.
    ask(name: string, second: string, third?: string, fourth?: string) {
      const [role, kind, aboutRole] = name === PEOPLE ? ['', second, undefined] : [second, third ?? 'listing', fourth]
      const wrong = named(name, role, kind, aboutRole)
      if (wrong) throw new Error(wrong)
      const category = categories.get(name)
      const fields = fieldsOf(category, kind as Kind)
      const who = kind === 'listing' ? role : aboutRole
      const names = Object.keys(fields).filter((key) => !fields[key]!.roles || who === undefined || fields[key]!.roles!.includes(who))
      // A listing's title first, then its description, then its preview, then the rest as the file has
      // them, contact last, since fieldsOf puts the shared fields after the category's; each after the
      // fields its when names.
      const first = kind === 'listing' ? ['title', 'description', ...previewOf(category!)].filter((key) => names.includes(key)) : []
      const spots = kind === 'listing' && holdsSpots(category!, role)
      const ordered: string[] = []
      const after = (key: string, path: string[] = []) => {
        if (ordered.includes(key) || path.includes(key)) return
        for (const other of Object.keys(fields[key]!.when ?? {})) if (names.includes(other)) after(other, [...path, key])
        ordered.push(key)
      }
      for (const key of [...first, ...names]) after(key)
      return ordered.map((key) => {
        const field = forRole(fields[key]!, who)
        const each = spots && field.type === 'price'
        const words = who !== undefined && field.ask?.as && Object.hasOwn(field.ask.as, who) ? field.ask.as[who] : undefined
        const label = words?.label ?? field.ask?.label ?? nameWords(key)
        const hint = words?.hint ?? field.ask?.hint
        const own = OWN_START[field.type]
        return {
          ...field,
          name: key,
          label,
          question: words?.question ?? field.ask?.question ?? label,
          ...(hint === undefined ? {} : { hint }),
          // Each key merges: the role's over the field's, the field's over the type's own.
          ...(own ? { start: { ...own, ...field.ask?.start, ...words?.start } } : {}),
          ...(field.type === 'choice' ? { choices: valuesOf(field, lists).map((value) => ({ value, label: labelOf(field, value, lists) })) } : {}),
          ...(each ? { each: true as const } : {}),
          takes: takesOf(kind as Kind, key, field, each),
        }
      })
    },

    match(field, a, b, options) {
      if (typeof field?.name !== 'string') throw new Error('match takes a field with its name, as ask gives it')
      if (a === undefined || b === undefined) return true
      // Spots: the offer's are at least the request's.
      if (field.name === SPOTS) return Number(a) >= Number(b)
      if (field.type === 'price') {
        // Prices in different currencies, or one per hour and one not, cannot be compared: they never block.
        const [offer, request] = [a as PriceValue, b as PriceValue]
        return offer.currency !== request.currency || offer.per !== request.per || Number(offer.amount) <= Number(request.amount)
      }
      // A field several for some roles only holds one answer from the others: each side is a list either way.
      const [xs, ys] = [listOf(a), listOf(b)]
      const today = field.type === 'date' ? todayOf(options) : 0
      const meet = (x: unknown, y: unknown): boolean => {
        switch (field.type) {
          case 'choice':
            return x === y
          case 'number':
            return numbersMeet(x as NumberValue, y as NumberValue)
          case 'place':
            return placesMeet(x as PlaceValue, y as PlaceValue)
          case 'date':
            return datesMeet(x as DateValue, y as DateValue, today)
          default:
            // Text, a photo and a link are read, not matched.
            return true
        }
      }
      return xs.some((x) => ys.some((y) => meet(x, y)))
    },

    read(field, value, options) {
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
    },
  }
}
