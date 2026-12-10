// The package on the test category, knitting.json, which holds every type and every key a field may
// hold: the four answers, checkEntry, match, read and ask, and the rest the package exports. The test
// category is read from a checkout of its own, with this checkout's lists.json, so these tests hold
// whatever categories/ holds. Every call runs on both entries, which must answer the same, and the last
// test asks each again with code from strings disallowed.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkConnect as checkConnectGiven, loadCategories as loadGiven, previewOf as previewGiven, type Files } from '../src/browser.ts'
import { labelOf as labelGiven, valuesOf as valuesGiven } from '../src/browser.ts'
import { CONNECT_BODY, HANDSHAKE, PEOPLE, SHARED, TAP_BODY, checkConnect, labelOf, loadCategories, nameWords, previewOf, valuesOf, type Asked, type Categories, type Category, type Directory, type Field, type Named } from '../src/index.ts'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const json = (path: string) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'))
const knitting: Category = JSON.parse(readFileSync(new URL('knitting.json', import.meta.url), 'utf8'))
const lists = json('lists.json')

/** The test category's files, with this checkout's People, and a checkout of them alone, for the Node entry to read. */
const directory: Directory = {
  people: json('directory.json').people,
  categories: [{ name: knitting.name, summary: knitting.summary, description: knitting.description, status: knitting.status, icon: knitting.icon, number: knitting.number, roles: knitting.roles }],
}
const labels = [PEOPLE, 'knitting/knitter', 'knitting/client']
const files: Files = { directory, labels, lists, categories: [knitting] }
const checkout = mkdtempSync(join(tmpdir(), 'categories-'))
after(() => rmSync(checkout, { recursive: true, force: true }))
mkdirSync(join(checkout, 'categories'))
writeFileSync(join(checkout, 'lists.json'), JSON.stringify(lists))
writeFileSync(join(checkout, 'directory.json'), JSON.stringify(directory))
writeFileSync(join(checkout, 'labels.json'), JSON.stringify(labels))
writeFileSync(join(checkout, 'categories/knitting.json'), JSON.stringify(knitting))
const categories = loadCategories(checkout)
const browser = loadGiven(files)

/** Every call the tests make on both entries, for the last test to make again with code from strings disallowed. */
const calls: [keyof Pick<Categories, 'checkEntry' | 'ask' | 'match' | 'read'>, ...unknown[]][] = []
/** A call on the Node entry and the browser entry, which must answer the same. */
const both = <M extends 'checkEntry' | 'ask' | 'match' | 'read'>(method: M, ...args: Parameters<Categories[M]>): ReturnType<Categories[M]> => {
  const call = (m: Categories) => (m[method] as (...a: unknown[]) => ReturnType<Categories[M]>)(...args)
  const answer = call(categories)
  assert.deepEqual(call(browser), answer, `${method} ${JSON.stringify(args)}: the entries answer differently`)
  // JSON turns undefined into null: a call with an argument left out is not made again.
  if (!args.includes(undefined)) calls.push([method, ...args])
  return answer
}
const check = (...args: Parameters<Categories['checkEntry']>) => both('checkEntry', ...args)
const ask = (...args: Parameters<Categories['ask']>) => both('ask', ...args)
// People's form, named alone: Parameters reads only the last overload, the category's.
const mine = (kind: string, body: unknown) => (both as (...args: unknown[]) => string | null)('checkEntry', PEOPLE, kind, body)
const askMine = (kind: string) => (both as (...args: unknown[]) => Asked[])('ask', PEOPLE, kind)
const today = { today: '2026-11-17' }
const match = (field: Named, a: unknown, b: unknown) => both('match', field, a, b, today)
const read = (field: Field, value: unknown) => both('read', field, value, today)

const K = 'knitting'
const subject = '9bpPbLYCPwNWq9BZqnJr3EqRNqymFZ4g58Zk9K86azDC'
const photo = { sha256: '04ea806c667cd600b86061122fb9a7192c76405d58e14d63d29c51825dc7ec86', type: 'image/jpeg', size: 48213 }
const madrid = { lat: '40.4168', lon: '-3.7038', radiusKm: 5 }
const price = { amount: '30', currency: 'EUR', per: 'hour' }
const inPerson = { handover: ['in-person'] }
const kids = { wearer: ['children'] }
const listing = (role: string, body: object) => check(K, role, 'listing', body)

test('the package reads a checkout: this one, by default or named, and the test category', () => {
  const here = loadCategories()
  assert.deepEqual(here.directory, json('directory.json'))
  assert.equal(here.directory.people.name, PEOPLE)
  assert.deepEqual(here.labels, json('labels.json'))
  assert.deepEqual(categories.labels, labels)
  assert.deepEqual(here.lists, lists)
  for (const { name } of here.directory.categories) assert.deepEqual(here.category(name), json(`categories/${name}.json`))
  assert.deepEqual(loadCategories(ROOT).directory, here.directory)
  assert.deepEqual(categories.directory, directory)
  assert.deepEqual(categories.category(K), knitting)
  assert.equal(categories.category('weaving'), undefined)
})

test('the browser entry holds the same files, and needs each category the directory lists', () => {
  assert.deepEqual(browser.directory, categories.directory)
  assert.deepEqual(browser.labels, categories.labels)
  assert.deepEqual(browser.category(K), categories.category(K))
  assert.throws(() => loadGiven({ ...files, categories: [] }), { message: 'the directory lists knitting, but no categories/knitting.json was given' })
  assert.equal(previewGiven, previewOf)
})

// Question 1: does this entry fit?

test('the category, the role, the kind and the body are named before any field', () => {
  assert.equal(check('weaving', 'weaver', 'listing', {}), 'weaving is not a category in the directory')
  assert.equal(check(K, 'seller', 'listing', {}), 'seller is not a role in knitting: its roles are knitter, client')
  assert.equal(check(K, 'knitter', 'offer', {}), 'offer is not a kind of entry: the kinds are listing, review, vouch, report and connection')
  assert.equal(check(K, 'knitter', 'review', { subject }, 'seller'), 'seller is not a role in knitting: its roles are knitter, client')
  assert.equal(check(K, 'knitter', 'listing', null), 'a listing is an object of its fields')
  assert.equal(check(K, 'knitter', 'listing', ['hat']), 'a listing is an object of its fields')
})

test('a listing may leave out any field, and holds only its category\'s, title and contact', () => {
  assert.equal(listing('knitter', {}), null)
  assert.equal(listing('knitter', { description: 'Hats', colour: 'red' }), 'a listing in knitting has no field colour')
  assert.equal(listing('knitter', { constructor: 'x' }), 'a listing in knitting has no field constructor')
  assert.equal(listing('knitter', JSON.parse('{ "__proto__": "x" }')), 'a listing in knitting has no field __proto__')
  for (const { role } of knitting.roles) assert.equal(listing(role, { title: 'Merino hats', contact: '+34 600 000 000' }), null)
  assert.equal(listing('knitter', { contact: ['+34 600 000 000'] }), 'contact takes text')
  assert.equal(check(K, 'knitter', 'review', { subject, contact: 'x' }), 'a review in knitting has no field contact')
  assert.equal(check(K, 'knitter', 'review', { subject, title: 'x' }), 'a review in knitting has no field title')
})

test('title: one line, not only spaces, of at most 60 characters, counted as characters', () => {
  for (const title of ["Levi's 501 jeans", 'Tennis for beginners', 'a'.repeat(60), '🧶'.repeat(60), 'é'.repeat(60)]) assert.equal(listing('knitter', { title }), null, title)
  const takes = 'title takes one line of at most 60 characters'
  for (const title of ['Merino hats\nand scarves', 'Merino hats\r', '', '   ', 'a'.repeat(61), '🧶'.repeat(61), 7, ['Merino hats']]) {
    assert.equal(listing('knitter', { title }), takes, JSON.stringify(title))
  }
  assert.equal(`title takes ${ask(K, 'knitter').find((f) => f.name === 'title')!.takes}`, takes)
})

test('the first field that does not fit is the one answered', () => {
  assert.equal(listing('knitter', { colour: 'red', wearer: ['dogs'] }), 'a listing in knitting has no field colour')
})

test('text: your own words; several, a list of different ones', () => {
  assert.equal(listing('knitter', { description: 'Warm jumpers, knitted to your chest.', yarns: ['merino', 'alpaca'] }), null)
  assert.equal(listing('knitter', { description: 7 }), 'description takes text')
  for (const yarns of ['merino', [], ['merino', 'merino'], [7]]) assert.equal(listing('knitter', { yarns }), 'yarns takes a list of one or more, each different, each text')
})

test("choice: one value from the field's own list, or from the shared list it names", () => {
  assert.equal(listing('knitter', { kind: ['hat', 'socks'], languages: ['es', 'en'], handover: ['shipped'], shipsTo: ['PT', 'XK'] }), null)
  const kind = 'kind takes a list of one or more, each different, each one of jumper, cardigan, scarf, hat, socks'
  for (const value of ['hat', ['shawl'], ['HAT'], ['hat', 'hat'], []]) assert.equal(listing('knitter', { kind: value }), kind)
  assert.equal(listing('knitter', { languages: ['spanish'] }), 'languages takes a list of one or more, each different, each one of the values in the languages list')
  assert.equal(check(K, 'client', 'review', { subject, again: 'maybe' }), 'again takes one of yes, no')
})

test('number: one number, or from one to another with either end open, whole or decimal', () => {
  for (const days of ['10', '0.5', { from: '9', to: '11' }, { from: '9', to: '9' }, { from: '13' }, { to: '6' }, { from: '-1', to: '1' }]) {
    assert.equal(listing('knitter', { days }), null)
  }
  const takes = 'days takes a number as decimal text, such as "2.5", or { from, to }: two such numbers, from no more than to, either left out for no limit that way'
  for (const days of [10, '1e3', '01', '2.', {}, { from: '11', to: '9' }, { from: 9 }, { from: '9', to: '11', step: '1' }, ['9', '11'], '9-11']) {
    assert.equal(listing('knitter', { days }), takes)
  }
  // Several numbers: two age bands.
  assert.equal(listing('knitter', { ...kids, age: [{ to: '1' }, { from: '2', to: '10' }] }), null)
  assert.match(listing('knitter', { ...kids, age: { from: '2', to: '10' } })!, /^age takes a list of one or more, each different, each a number/)
})

test('price: one answer, an amount and a currency, and per hour only where its field is hourly', () => {
  for (const value of [price, { amount: '35', currency: 'EUR' }, { amount: '0', currency: 'USD' }, { amount: '12.50', currency: 'GBP' }]) assert.equal(listing('knitter', { price: value }), null, JSON.stringify(value))
  // The knitter's listing may hold spots, so its price is for one spot.
  const each = 'price takes { amount, currency, per }: amount as decimal text, currency a code such as USD, and per "hour" for a price per hour, or left out for the whole deal; the amount is for one spot'
  const wrong = [[price], [], { ...price, per: 'day' }, { ...price, per: 'item' }, { ...price, count: '3' }, { ...price, note: 'at least 2 hours' }, { ...price, amount: '-1' }, { ...price, amount: 30 }, { ...price, currency: 'eur' }, { amount: '30' }, { currency: 'EUR' }, '30 EUR']
  for (const value of wrong) assert.equal(listing('knitter', { price: value }), each, JSON.stringify(value))
  assert.equal(`price takes ${ask(K, 'knitter').find((f) => f.name === 'price')!.takes}`, each)
  // The client's listing holds no spots.
  assert.equal(listing('client', { price: { amount: '100', currency: 'EUR' } }), null)
  assert.equal(listing('client', { price: [price] }), 'price takes { amount, currency, per }: amount as decimal text, currency a code such as USD, and per "hour" for a price per hour, or left out for the whole deal')
  // A price field that is not hourly: the whole deal, always.
  assert.equal(listing('knitter', { deposit: { amount: '40', currency: 'EUR' } }), null)
  const total = 'deposit takes { amount, currency }: amount as decimal text and currency a code such as USD, for the whole deal; the amount is for one spot'
  for (const value of [[{ amount: '40', currency: 'EUR' }], { amount: '40', currency: 'EUR', per: 'hour' }]) assert.equal(listing('knitter', { deposit: value }), total)
})

test('place: a circle, its centre and its radius, and nothing else', () => {
  const { radiusKm: _r, ...noRadius } = madrid
  for (const area of [madrid, { ...madrid, radiusKm: 0 }]) assert.equal(listing('client', { ...inPerson, area }), null)
  const takes = 'area takes { lat, lon, radiusKm }: lat and lon as decimal text, and radiusKm in whole kilometres'
  for (const area of [noRadius, { ...madrid, name: 'Madrid' }, { ...madrid, country: 'ES' }, { country: 'ES' }, { ...madrid, radiusKm: 1.5 }, { ...madrid, radiusKm: -1 }, { ...madrid, lat: '90.1' }, { ...madrid, lat: 40.4 }, 'Madrid']) {
    assert.equal(listing('client', { ...inPerson, area }), takes)
  }
})

test('date: days, and hours with their zone if wanted', () => {
  const due = (value: unknown) => listing('client', { due: value })
  const fine = [
    { on: '2026-11-24' }, { from: '2027-06-01', to: '2027-08-31' }, { from: '2027-06-01', to: '2027-06-01' }, { on: '2028-02-29' },
    { every: ['saturday'] }, { every: ['saturday'], from: '2027-05-01' }, { every: ['saturday'], to: '2027-09-30' },
    { every: ['saturday'], from: '2027-05-01', to: '2027-09-30', start: '10:00', zone: 'Europe/Lisbon' },
    { on: '2026-12-06', start: '15:00', end: '18:00', zone: 'Europe/Madrid' }, { every: ['friday'], start: '22:00', end: '02:00', zone: 'Europe/Madrid' },
    { on: '2026-11-24', start: '09:00', zone: 'America/Argentina/Buenos_Aires' }, { on: '2026-11-24', start: '09:00', zone: 'UTC' },
  ]
  for (const value of fine) assert.equal(due(value), null, JSON.stringify(value))
  const takes = 'due takes { on }, { every, from, to } with from and to if wanted, or { from, to }: days as YYYY-MM-DD, from no later than to, every a list of weekdays, monday to sunday, all seven for hours on any day; and, if wanted, start, and end if wanted, as HH:MM, end not the same as start, with zone, a time zone by name such as Europe/Madrid'
  const wrong = [
    // A span holds both its ends.
    { from: '2027-06-01' }, { to: '2027-01-15' }, { every: ['saturday'], from: '2027-05-01', to: '2027-04-30' },
    {}, { on: '2026-02-29' }, { on: '2026-11-31' }, { on: '2026-11-24T10:00:00Z' }, { on: '24/11/2026' }, { on: '2026-11-24', to: '2026-11-25' },
    { from: '2026-12-02', to: '2026-12-01' }, { every: [] }, { every: ['Saturday'] }, { every: ['saturday', 'saturday'] }, { every: 'saturday' },
    { on: '2026-11-24', start: '10:00' }, { on: '2026-11-24', zone: 'Europe/Madrid' }, { on: '2026-11-24', start: '10:00', end: '10:00', zone: 'Europe/Madrid' },
    { on: '2026-11-24', end: '10:00', zone: 'Europe/Madrid' }, { on: '2026-11-24', start: '24:00', zone: 'Europe/Madrid' }, { on: '2026-11-24', start: '9:00', zone: 'Europe/Madrid' },
    { on: '2026-11-24', start: '10:00', zone: '+01:00' }, { on: '2026-11-24', start: '10:00', zone: 'Europe/Atlantis' }, { on: '2026-11-24', at: '10:00' }, '2026-11-24',
    { on: '2026-11-24', part: 'morning' }, { on: '2026-11-24', part: 'night', zone: 'Europe/Madrid' }, { on: '2026-11-24', part: 'Morning', zone: 'Europe/Madrid' },
    { on: '2026-11-24', part: 'morning', start: '09:00', zone: 'Europe/Madrid' }, { on: '2026-11-24', part: 'morning', end: '12:00', zone: 'Europe/Madrid' },
    // Hours are clock times: a part of the day is no time.
    { every: ['thursday'], part: 'morning', zone: 'Europe/London' }, { on: '2026-11-28', part: 'evening', zone: 'Europe/Madrid' },
    { from: '2026-12-05', to: '2026-12-07', part: 'afternoon', zone: 'Europe/Madrid' },
    // A date holds no spots of its own: spots is the listing's.
    { on: '2026-11-28', start: '10:00', zone: 'Europe/Lisbon', spots: '3' },
  ]
  for (const value of wrong) assert.equal(due(value), takes, JSON.stringify(value))
  // Weekly hours are several date answers.
  const week = [{ every: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'], start: '09:00', end: '17:00', zone: 'Europe/Madrid' }, { every: ['saturday'], start: '10:00', end: '14:00', zone: 'Europe/Madrid' }]
  assert.equal(listing('knitter', { ...inPerson, meet: week }), null)
  assert.match(listing('knitter', { ...inPerson, meet: week[0] })!, /^meet takes a list of one or more, each different/)
})

test('spots: one whole number from 0, only in a listing by a role it is for', () => {
  for (const spots of ['0', '4', '12']) assert.equal(listing('knitter', { spots }), null)
  const takes = 'spots takes one whole number from 0 as decimal text, such as "4", where "0" is full'
  for (const spots of ['1.5', '-1', '01', '', 4, { from: '1', to: '4' }, ['4']]) assert.equal(listing('knitter', { spots }), takes)
  assert.equal(`spots takes ${ask(K, 'knitter').find((f) => f.name === 'spots')!.takes}`, takes)
  assert.equal(listing('client', { spots: '2' }), 'spots is for listings by knitter')
})

test('several may name roles: a list of answers from those, one answer from the rest', () => {
  const jumper = { kind: ['jumper'], wearer: ['women'] }
  assert.equal(listing('knitter', { ...jumper, size: ['s', 'm'] }), null)
  assert.equal(listing('client', { ...jumper, size: 'm' }), null)
  assert.equal(listing('knitter', { ...jumper, size: 'm' }), 'size takes a list of one or more, each different, each one of xs, s, m, l, xl')
  assert.equal(listing('client', { ...jumper, size: ['m'] }), 'size takes one of xs, s, m, l, xl')
  // ask gives each role its own: several for the knitter, one answer for the client.
  const size = (role: string) => ask(K, role).find((f) => f.name === 'size')!
  assert.equal(size('knitter').several, true)
  assert.equal(size('client').several, undefined)
  assert.equal(size('client').takes, 'one of xs, s, m, l, xl')
  // In a review, the role is the one reviewed; with none given, the field takes one answer or a list.
  const again = { type: 'choice' as const, values: ['yes', 'no'], several: ['knitter'] }
  const reviewed = loadGiven({ ...files, categories: [{ ...knitting, review: { ...knitting.review, again } }] })
  assert.equal(reviewed.checkEntry(K, 'client', 'review', { subject, again: ['yes'] }, 'knitter'), null)
  assert.equal(reviewed.checkEntry(K, 'client', 'review', { subject, again: 'yes' }, 'knitter'), 'again takes a list of one or more, each different, each one of yes, no')
  assert.equal(reviewed.checkEntry(K, 'knitter', 'review', { subject, again: 'yes' }, 'client'), null)
  for (const value of ['yes', ['yes']]) assert.equal(reviewed.checkEntry(K, 'knitter', 'review', { subject, again: value }), null)
  assert.equal(reviewed.ask(K, 'knitter', 'review').find((f) => f.name === 'again')!.takes, 'from knitter, a list of one or more, each different, each one of yes, no; from any other role, one of yes, no')
  // match and read take one answer or a list alike.
  const field: Named = { name: 'size', ...knitting.listing.size! }
  assert.equal(match(field, ['s', 'm'], 'm'), true)
  assert.equal(match(field, ['s', 'l'], 'm'), false)
  assert.equal(read(field, 'm'), 'M')
  assert.equal(read(field, ['s', 'm']), 'S and M')
})

test("photo: one of the entry's files, by its SHA-256; link: a web address", () => {
  assert.equal(listing('knitter', { photos: [photo.sha256], files: [photo] }), null)
  assert.equal(listing('knitter', { photos: [photo.sha256] }), "photos names a file the body's files do not list")
  assert.match(listing('knitter', { photos: [photo], files: [photo] })!, /^photos takes a list of one or more, each different, each the SHA-256/)
  assert.equal(listing('client', { description: 'A hat like this', files: [photo] }), null)
  for (const shop of ['https://example.com', 'http://example.com/shop?page=2#top', 'https://knit.example/']) assert.equal(listing('knitter', { shop }), null)
  for (const shop of ['example.com', 'https://', 'https://exa mple.com', 'ftp://example.com', 'https:// example.com']) {
    assert.equal(listing('knitter', { shop }), 'shop takes a web address, starting with https:// or http://')
  }
})

test('a field kept for some roles fits only a listing by one of them', () => {
  assert.equal(listing('client', { photos: [photo.sha256], files: [photo] }), 'photos is for listings by knitter')
  assert.equal(listing('knitter', { due: { on: '2026-12-01' } }), 'due is for listings by client')
})

test('a field with when is held only where the fields it names hold one of its values; several match when any does', () => {
  assert.equal(listing('client', { kind: ['socks'], footLength: '24.5' }), null)
  assert.equal(listing('client', { kind: ['hat'], footLength: '24.5' }), 'footLength is only for a listing whose kind is socks')
  assert.equal(listing('client', { footLength: '24.5' }), 'footLength is only for a listing whose kind is socks')
  const sized = 'size is only for a listing whose wearer is women or men, and whose kind is jumper or cardigan'
  assert.equal(listing('knitter', { kind: ['jumper'], wearer: ['men', 'children'], size: ['m'] }), null)
  assert.equal(listing('knitter', { kind: ['jumper'], wearer: ['children'], size: ['m'] }), sized)
  assert.equal(listing('knitter', { kind: ['scarf'], wearer: ['women'], size: ['m'] }), sized)
  assert.equal(listing('knitter', { handover: ['shipped'], area: madrid }), 'area is only for a listing whose handover is in-person')
  assert.equal(listing('knitter', { handover: ['shipped', 'in-person'], area: madrid }), null)
})

test('a review holds the fields every review holds, and its category adds others, kept to the role reviewed', () => {
  const address = `${subject}/listing/jumper`
  assert.equal(check(K, 'client', 'review', { subject, score: '8.5', text: 'Warm and well made.', listing: address, onTime: 'no', daysLate: '3' }, 'knitter'), null)
  for (const score of ['1', '10', '10.0', '9.5']) assert.equal(check(K, 'client', 'review', { subject, score }), null)
  // Score takes what ask says it takes, and nothing else: one number, never a range.
  const score = 'score takes one number from "1" to "10" with at most one decimal, such as "8.5"'
  for (const wrong of ['0', '11', '8.55', '-1', 8, { from: '7', to: '8' }, ['8']]) assert.equal(check(K, 'client', 'review', { subject, score: wrong }), score)
  assert.equal(`score takes ${ask(K, 'client', 'review', 'knitter').find((f) => f.name === 'score')!.takes}`, score)
  assert.equal(ask(K, 'client', 'review', 'knitter').find((f) => f.name === 'listing')!.takes, "a listing's address, <profile address>/listing/<id>")
  assert.equal(check(K, 'client', 'review', { subject, listing: `${subject}/offer/jumper` }), "listing takes a listing's address, <profile address>/listing/<id>")
  assert.equal(check(K, 'knitter', 'review', { subject, onTime: 'yes' }, 'client'), 'onTime is for reviews of knitter')
  assert.equal(check(K, 'knitter', 'review', { subject, onTime: 'yes' }), null)
  assert.equal(check(K, 'client', 'review', { subject, onTime: 'yes', daysLate: '2' }, 'knitter'), 'daysLate is only for a review whose onTime is no')
  for (const kind of ['review', 'report']) assert.equal(check(K, 'client', kind, { text: 'x' }), `a ${kind} names its subject: the address of the profile it is about`)
  assert.equal(check(K, 'client', 'report', { subject, score: '1' }), 'a report in knitting has no field score')
})

test('People holds connections, vouches and reports, and nothing else; a connection or a vouch fits nowhere else, and a report anywhere', () => {
  assert.equal(PEOPLE, 'people')
  for (const kind of ['vouch', 'report']) {
    assert.equal(mine(kind, { subject, text: 'I have known them for years.' }), null)
    assert.equal(mine(kind, { text: 'x' }), `a ${kind} names its subject: the address of the profile it is about`)
    assert.equal(mine(kind, { subject, score: '1' }), `a ${kind} in People has no field score`)
    assert.equal(mine(kind, null), `a ${kind} is an object of its fields`)
  }
  // A connection says "we know each other", and holds its subject alone.
  assert.equal(mine('connection', { subject }), null)
  assert.equal(mine('connection', {}), 'a connection names its subject: the address of the profile it is about')
  assert.equal(mine('connection', { subject, text: 'Old friends.' }), 'a connection in People has no field text')
  assert.equal(mine('connection', { subject: [subject] }), 'subject takes text')
  assert.equal(check(K, 'client', 'report', { subject, text: 'The jumper was never sent.' }), null)
  for (const kind of ['vouch', 'connection']) {
    const there = `a ${kind} fits only in People: trust is about a person, not a role in a category`
    for (const { role } of knitting.roles) assert.equal(check(K, role, kind, { subject }), there)
    assert.throws(() => categories.ask(K, 'knitter', kind), { message: there })
  }
  const listing = 'a listing fits only in a category profile: it offers or requests as a role in a category'
  const review = 'a review fits only in a category profile: ratings stay in a category, and are about skill'
  assert.equal(mine('listing', { title: 'Merino hats' }), listing)
  assert.equal(mine('listing', {}), listing)
  assert.equal(mine('review', { subject, score: '9' }), review)
  assert.equal(mine('offer', {}), 'offer is not a kind of entry: the kinds are listing, review, vouch, report and connection')
  // ask agrees: People asks a connection, a vouch or a report, and a category profile never a connection or a vouch.
  assert.deepEqual(askMine('connection').map((f) => f.name), ['subject'])
  assert.equal(askMine('connection')[0]!.question, 'Who do you know?')
  assert.deepEqual(askMine('vouch').map((f) => f.name), ['subject', 'text'])
  assert.equal(askMine('vouch')[1]!.question, 'How do you know they are real and honest?')
  assert.deepEqual(askMine('report').map((f) => f.name), ['subject', 'text'])
  assert.throws(() => categories.ask(PEOPLE, 'listing'), { message: listing })
  assert.throws(() => categories.ask(PEOPLE, 'review'), { message: review })
})

test('a review or a report may carry a handshake: two taps, one each way between the writer and the subject, within a day', () => {
  const writer = 'Hx3hWq9kVwqTdP1aYbJ6S2mC7nR8eF4gL5uZ2vX9tKcA'
  const [t, day] = [1764590400000, 86_400_000]
  const tap = (from: string, to: string, time: number) => ({ from, to, time, body: TAP_BODY, sig: 'A'.repeat(86) })
  const handshake = [tap(writer, subject, t), tap(subject, writer, t + day)]
  const review = (value: unknown) => check(K, 'client', 'review', { subject, score: '9', handshake: value }, 'knitter')
  assert.equal(HANDSHAKE, 'handshake')
  assert.deepEqual(TAP_BODY, { handshake: true })
  assert.equal(review(handshake), null)
  // Either side taps first, and a tap may name its sender's host, as any message may.
  assert.equal(review([...handshake].reverse()), null)
  assert.equal(review([{ ...handshake[0], host: 'https://host.example' }, handshake[1]]), null)
  assert.equal(check(K, 'client', 'report', { subject, text: 'The jumper was never sent.', handshake }), null)
  assert.equal(mine('report', { subject, text: 'Not who they say.', handshake }), null)
  // Only a review and a report carry one.
  assert.equal(listing('client', { handshake }), 'a listing in knitting has no field handshake')
  for (const kind of ['vouch', 'connection']) assert.equal(mine(kind, { subject, handshake }), `a ${kind} in People has no field handshake`)
  // What needs no signature, each in its own words, after every field.
  assert.equal(check(K, 'client', 'review', { subject, score: '11', handshake: [] }, 'knitter'), 'score takes one number from "1" to "10" with at most one decimal, such as "8.5"')
  const two = 'handshake takes two taps, one each way between the writer and the subject'
  for (const wrong of [[], [handshake[0]], [...handshake, handshake[0]], handshake[0], true]) assert.equal(review(wrong), two)
  assert.equal(review([{ ...handshake[0], key: writer }, handshake[1]]), "handshake's taps name no access key: each is signed by its sender's own main key")
  const shape = "handshake's taps are each a message as the standard signs one: { from, to, time, body, sig }, and host if wanted; from, to, sig and host as text, time whole milliseconds since 1970"
  for (const wrong of [{ files: [] }, { time: String(t) }, { time: -1 }, { time: 1.5 }, { sig: 1 }, { host: null }, { from: null }]) {
    assert.equal(review([{ ...handshake[0], ...wrong }, handshake[1]]), shape)
  }
  const { sig: _sig, ...unsigned } = handshake[0]!
  assert.equal(review([unsigned, handshake[1]]), shape)
  assert.equal(review(['tap', handshake[1]]), shape)
  for (const body of [{ text: 'handshake' }, { handshake: true, listing: 'jumper' }, { handshake: 'yes' }, undefined]) {
    const { body: _body, ...rest } = handshake[0]!
    assert.equal(review([body === undefined ? rest : { ...rest, body }, handshake[1]]), 'handshake\'s taps each hold the body { "handshake": true }, and nothing else')
  }
  const mirror = "handshake's taps go one each way between two profiles: each one's from is the other's to"
  assert.equal(review([handshake[0], handshake[0]]), mirror)
  assert.equal(review([tap(subject, subject, t), tap(subject, subject, t)]), mirror)
  const other = 'Ck2LpQ8wZr5TvN1yHs7Bd3Fm9Gx4Jc6Ka2Wq5Ue8Rt1Y'
  assert.equal(review([tap(writer, other, t), tap(other, writer, t)]), "handshake's taps are one to the subject and one from it")
  assert.equal(review([tap(writer, subject, t), tap(subject, writer, t - day - 1)]), "handshake's taps are dated within one day of each other")
  // No form asks for one: the app attaches it.
  assert.ok(!ask(K, 'client', 'review', 'knitter').some((f) => f.name === HANDSHAKE))
  assert.ok(!ask(K, 'client', 'report').some((f) => f.name === HANDSHAKE))
})

test('a connect message: one message by its sender\'s main key, its body connect, and if wanted a name and a proof made from the sender\'s People for the receiver', () => {
  assert.equal(checkConnectGiven, checkConnect)
  assert.deepEqual(CONNECT_BODY, { connect: true })
  const [sender, receiver] = [subject, 'Hx3hWq9kVwqTdP1aYbJ6S2mC7nR8eF4gL5uZ2vX9tKcA']
  const t = 1764590400000
  // A facts proof as the standard writes one in JSON, made from the sender's People profile for the receiver.
  const proof = {
    verifier: 'Ck2LpQ8wZr5TvN1yHs7Bd3Fm9Gx4Jc6Ka2Wq5Ue8Rt1Y',
    verifierName: 'Example verifier',
    label: PEOPLE,
    profile: sender,
    time: t,
    to: receiver,
    shown: [{ name: 'given name', value: 'Ana' }],
    match: '1234567890',
    proof: 'A'.repeat(342),
  }
  const message = (body: unknown, more: object = {}) => ({ from: sender, to: receiver, time: t, body, sig: 'A'.repeat(86), ...more })
  assert.equal(checkConnect(message(CONNECT_BODY)), null)
  assert.equal(checkConnect(message({ ...CONNECT_BODY, name: 'Ana' })), null)
  assert.equal(checkConnect(message({ ...CONNECT_BODY, proof })), null)
  assert.equal(checkConnect(message({ ...CONNECT_BODY, name: 'Ana María', proof }, { host: 'https://host.example' })), null)
  // Sent later, the same: either side may send again.
  assert.equal(checkConnect(message({ ...CONNECT_BODY, proof: { ...proof, time: t + 86_400_000 } }, { time: t + 86_400_000 })), null)
  // The message: a message as the standard signs one, by its sender's own main key, from one profile to another.
  assert.equal(checkConnect(message(CONNECT_BODY, { key: sender })), "a connect message names no access key: it is signed by its sender's own main key")
  const shape = 'a connect message is a message as the standard signs one: { from, to, time, body, sig }, and host if wanted; from, to, sig and host as text, time whole milliseconds since 1970'
  for (const wrong of [{ files: [] }, { time: String(t) }, { time: -1 }, { time: 1.5 }, { sig: 1 }, { host: null }, { from: null }, { text: 'Hi' }]) {
    assert.equal(checkConnect(message(CONNECT_BODY, wrong)), shape)
  }
  const { sig: _sig, ...unsigned } = message(CONNECT_BODY)
  for (const wrong of [unsigned, null, 'connect', [message(CONNECT_BODY)]]) assert.equal(checkConnect(wrong), shape)
  assert.equal(checkConnect(message(CONNECT_BODY, { to: sender })), 'a connect message goes from one profile to another')
  // The body: connect, and if wanted name and proof, nothing else. A tap is no connect message.
  const body = 'a connect message\'s body holds "connect": true, and if wanted name and proof, and nothing else'
  for (const wrong of [{}, { connect: 'yes' }, { name: 'Ana' }, { ...CONNECT_BODY, text: 'Hi' }, TAP_BODY, { ...TAP_BODY, ...CONNECT_BODY }, [CONNECT_BODY], null, undefined]) {
    assert.equal(checkConnect(message(wrong)), body)
  }
  // The name: what the sender asks to be called, one line of at most 60 characters, as a title.
  const name = 'name takes one line of at most 60 characters'
  assert.equal(checkConnect(message({ ...CONNECT_BODY, name: '名'.repeat(60) })), null)
  for (const wrong of ['', '   ', 'Ana\nMaría', 'a'.repeat(61), ['Ana'], 1, null]) assert.equal(checkConnect(message({ ...CONNECT_BODY, name: wrong })), name)
  // The proof: an object, from the sender's People profile, for the receiver. The rest of it is the standard's to read and check.
  for (const wrong of ['proof', [proof], null]) assert.equal(checkConnect(message({ ...CONNECT_BODY, proof: wrong })), 'proof takes a facts proof, as the standard writes one in JSON')
  const from = "proof is shown from the sender's People profile: its label is people, and its profile the message's from"
  for (const wrong of [{ label: 'knitting/knitter' }, { label: undefined }, { profile: receiver }]) assert.equal(checkConnect(message({ ...CONNECT_BODY, proof: { ...proof, ...wrong } })), from)
  for (const wrong of [{ to: sender }, { to: undefined }]) assert.equal(checkConnect(message({ ...CONNECT_BODY, proof: { ...proof, ...wrong } })), "proof is made for the receiver: its to is the message's to")
  // A connect message is never an entry, and what one calls the other never goes in a connection, which holds its subject alone.
  assert.equal(mine('connection', { subject, name: 'Ana' }), 'a connection in People has no field name')
  assert.deepEqual(askMine('connection').map((f) => f.name), ['subject'])
})

// Question 2: do these two answers match?

const date: Named = { name: 'when', type: 'date' }
const dates: Named = { name: 'days', type: 'date', several: true }
const Z = 'Europe/Madrid'
const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']

test('a cleaner free Monday to Friday 9 to 17 and Saturday 10 to 14', () => {
  const cleaner = [{ every: weekdays, start: '09:00', end: '17:00', zone: Z }, { every: ['saturday'], start: '10:00', end: '14:00', zone: Z }]
  const client = (answer: object) => match(dates, cleaner, [answer])
  assert.equal(client({ on: '2026-11-24' }), true, 'Tuesday 24 November')
  assert.equal(client({ on: '2026-11-22' }), false, 'Sunday 22 November')
  assert.equal(client({ on: '2026-11-21', start: '16:00', zone: Z }), false, 'Saturday 21 November at 16:00')
  assert.equal(client({ on: '2026-11-21', start: '11:00', zone: Z }), true, 'Saturday 21 November at 11:00')
  assert.equal(client({ from: '2026-11-24', to: '2026-11-28' }), true, 'between 24 and 28 November')
  assert.equal(client({ every: ['tuesday'], start: '09:00', end: '12:00', zone: Z }), true, 'every Tuesday 9 to 12')
  assert.equal(client({ every: ['sunday'] }), false, 'every Sunday')
})

test('a tutor in Madrid and a student in Monterrey meet where their real hours overlap', () => {
  const student = { every: ['monday'], start: '09:00', end: '12:00', zone: 'America/Monterrey' }
  assert.equal(match(date, { every: ['monday'], start: '16:00', end: '20:00', zone: Z }, student), true)
  assert.equal(match(date, { every: ['monday'], start: '09:00', end: '12:00', zone: Z }, student), false)
})

test('spans of days overlap, and a repeat with no end runs on', () => {
  const host = { from: '2027-06-01', to: '2027-08-31' }
  assert.equal(match(date, host, { from: '2027-08-20', to: '2027-09-10' }), true)
  assert.equal(match(date, host, { from: '2027-10-01', to: '2027-10-31' }), false)
  assert.equal(match(date, { every: ['saturday'], from: '2027-06-01' }, { from: '2027-10-01', to: '2027-10-31' }), true)
})

test('a weekly tour meets the days a guest is there', () => {
  const tour = { every: ['saturday'], from: '2027-05-01', to: '2027-09-30', start: '10:00', zone: 'Europe/Lisbon' }
  assert.equal(match(date, tour, { from: '2027-07-03', to: '2027-07-09' }), true)
  assert.equal(match(date, tour, { from: '2027-11-01', to: '2027-11-30' }), false)
})

test('several answers match when any pair does', () => {
  const guide = [{ on: '2027-04-02' }, { on: '2027-04-09' }, { on: '2027-04-16' }]
  assert.equal(match(dates, guide, [{ on: '2027-04-09' }]), true)
  assert.equal(match(dates, guide, [{ on: '2027-04-10' }]), false)
})

test("hours apply to each day of a span, and an end before the start runs past midnight", () => {
  const event = { from: '2026-12-05', to: '2026-12-07', start: '09:00', end: '14:00', zone: Z }
  assert.equal(match(date, event, { on: '2026-12-06', start: '15:00', end: '18:00', zone: Z }), false)
  assert.equal(match(date, event, { on: '2026-12-06', start: '08:00', end: '11:00', zone: Z }), true)
  const friday = { every: ['friday'], start: '22:00', end: '02:00', zone: Z }
  assert.equal(match(date, friday, { on: '2026-11-21', start: '01:00', zone: Z }), true)
  assert.equal(match(date, friday, { every: ['saturday'], start: '01:00', zone: Z }), true)
  assert.equal(match(date, friday, { on: '2026-11-21', start: '03:00', zone: Z }), false)
})

test('days with no hours are whole days, read in the zone of the answer they meet', () => {
  assert.equal(match(date, { every: weekdays }, { every: ['wednesday'], start: '17:00', end: '19:00', zone: Z }), true)
  assert.equal(match(date, { every: weekdays }, { on: '2026-11-18', start: '17:00', end: '19:00', zone: Z }), true)
  // Late on Saturday in Tokyo is still Saturday there: a Sunday with no hours of its own does not meet it.
  assert.equal(match(date, { on: '2026-11-22' }, { on: '2026-11-21', start: '23:00', zone: 'Asia/Tokyo' }), false)
  assert.equal(match(date, { on: '2026-11-21' }, { on: '2026-11-21', start: '23:00', zone: 'Asia/Tokyo' }), true)
})

test("a New York tutor's Mondays at 16:00 read as 16:00 in New York, in January and in July", () => {
  const tutor = { every: ['monday'], start: '16:00', zone: 'America/New_York' }
  assert.equal(match(date, tutor, { on: '2027-01-04', start: '21:00', zone: 'UTC' }), true)
  assert.equal(match(date, tutor, { on: '2027-01-04', start: '20:00', zone: 'UTC' }), false)
  assert.equal(match(date, tutor, { on: '2027-07-05', start: '20:00', zone: 'UTC' }), true)
  assert.equal(match(date, tutor, { on: '2027-07-05', start: '21:00', zone: 'UTC' }), false)
})

test('two weekly answers are compared in the week of a given day', () => {
  // Madrid moves its clocks on 28 March 2027, New York on 14 March: in between, 15:00 in Madrid is 10:00 in New York, not 9:00.
  const madrid15 = { every: ['monday'], start: '15:00', zone: Z }
  const ny9 = { every: ['monday'], start: '09:00', end: '09:30', zone: 'America/New_York' }
  assert.equal(categories.match(date, madrid15, ny9, { today: '2026-11-17' }), true)
  assert.equal(categories.match(date, madrid15, ny9, { today: '2027-03-17' }), false)
  assert.throws(() => categories.match(date, madrid15, ny9, { today: '17/11/2026' }), { message: 'today is "17/11/2026", and takes a day as YYYY-MM-DD' })
})

test('hours hold their start and not their end, each read in its zone', () => {
  const saturday = { on: '2026-11-28', start: '06:00', end: '12:00', zone: Z }
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '06:00', zone: Z }), true)
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '11:59', zone: Z }), true)
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '12:00', zone: Z }), false)
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '05:00', end: '06:30', zone: Z }), true)
  assert.equal(match(date, saturday, { on: '2026-11-28' }), true, 'the whole of that day')
  assert.equal(match(date, saturday, { on: '2026-11-29' }), false)
  // A span that starts where another ends shares no moment with it.
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '12:00', end: '18:00', zone: Z }), false)
  // 9:00 to 12:00 in London is 10:00 to 13:00 in Madrid in November.
  const london = { on: '2026-11-26', start: '09:00', end: '12:00', zone: 'Europe/London' }
  assert.equal(match(date, london, { on: '2026-11-26', start: '12:30', end: '13:30', zone: Z }), true)
  assert.equal(match(date, london, { on: '2026-11-26', start: '13:00', zone: Z }), false)
})

test('places match when their circles touch', () => {
  const place: Named = { name: 'area', type: 'place' }
  const getafe = { lat: '40.3083', lon: '-3.7327', radiusKm: 10 }
  const toledo = { lat: '39.8628', lon: '-4.0273', radiusKm: 5 }
  const retiro = { lat: '40.4153', lon: '-3.6845', radiusKm: 0 }
  assert.equal(match(place, madrid, getafe), true)
  assert.equal(match(place, madrid, toledo), false)
  assert.equal(match(place, retiro, madrid), true)
})

test('numbers match when they overlap, choices when the same, and an answer left out matches anything', () => {
  const age: Named = { name: 'age', type: 'number', unit: 'years' }
  assert.equal(match(age, { from: '9', to: '11' }, '10'), true)
  assert.equal(match(age, { from: '18' }, { from: '30', to: '40' }), true)
  assert.equal(match(age, { to: '6' }, '7'), false)
  assert.equal(match({ ...age, several: true }, [{ from: '3', to: '5' }, { from: '9', to: '11' }], [{ from: '6', to: '8' }]), false)
  assert.equal(match({ ...age, several: true }, [{ from: '3', to: '5' }, { from: '9', to: '11' }], ['10']), true)
  const kind: Named = { name: 'kind', type: 'choice', values: ['hat', 'socks'] }
  assert.equal(match(kind, 'hat', 'hat'), true)
  assert.equal(match(kind, 'hat', 'socks'), false)
  assert.equal(match({ ...kind, several: true }, ['hat', 'socks'], ['socks']), true)
  for (const field of [age, kind, date, { ...kind, several: true as const }]) assert.equal(match(field, undefined, ['10']), true)
  assert.equal(match({ name: 'area', type: 'place', several: true }, [{ lat: '40.4168', lon: '-3.7038', radiusKm: 5 }], undefined), true)
})

test("prices: the offer's costs no more than the request's, in the same currency and the same per", () => {
  const field: Named = { name: 'price', type: 'price', hourly: true }
  const offer = { amount: '35', currency: 'EUR' }
  assert.equal(match(field, offer, { amount: '35', currency: 'EUR' }), true)
  assert.equal(match(field, offer, { amount: '34.99', currency: 'EUR' }), false)
  const hour = { amount: '20', currency: 'EUR', per: 'hour' }
  assert.equal(match(field, hour, { amount: '25', currency: 'EUR', per: 'hour' }), true)
  assert.equal(match(field, hour, { amount: '15', currency: 'EUR', per: 'hour' }), false)
  // Prices that cannot be compared never block: another currency, or one per hour and one for the whole deal.
  assert.equal(match(field, offer, { amount: '10', currency: 'USD' }), true)
  assert.equal(match(field, hour, { amount: '10', currency: 'EUR' }), true)
})

test("spots: the offer's are at least the request's", () => {
  const spots: Named = { name: 'spots', type: 'number' }
  assert.equal(match(spots, '12', '3'), true)
  assert.equal(match(spots, '3', '3'), true)
  assert.equal(match(spots, '2', '3'), false)
  assert.equal(match(spots, '0', '1'), false)
  assert.equal(match(spots, undefined, '3'), true)
  assert.equal(match(spots, '0', undefined), true)
  // The same answers in a number by another name overlap, or not.
  assert.equal(match({ ...spots, name: 'rooms' }, '12', '3'), false)
  // A field with no name could be spots, so match throws rather than guess.
  assert.throws(() => categories.match({ type: 'number' } as Named, '12', '3'), { message: 'match takes a field with its name, as ask gives it' })
})

test('text, a photo and a link are read, not matched', () => {
  for (const type of ['text', 'photo', 'link'] as const) assert.equal(match({ name: type, type }, 'a', 'b'), true)
})

// Question 3: how does this answer read, in plain English?

const full = (field: Field, value: unknown) => both('read', field, value, { ...today, full: true })

test('one day reads as a line, or in full for the listing', () => {
  const morning = { on: '2026-12-05', start: '10:00', end: '13:00', zone: Z }
  assert.equal(read(date, morning), 'Sat, Dec 5 at 10:00')
  assert.equal(read(date, { on: '2026-12-05' }), 'Sat, Dec 5')
  assert.equal(full(date, morning), 'Saturday, December 5 · 10:00 to 13:00')
  assert.equal(full(date, { on: '2026-12-05', start: '10:00', zone: Z }), 'Saturday, December 5 · 10:00')
  assert.equal(full(date, { on: '2026-12-05' }), 'Saturday, December 5')
  assert.equal(read(dates, [{ on: '2026-12-05', start: '10:00', zone: Z }, { on: '2026-12-12', start: '10:00', zone: Z }]), 'Sat, Dec 5 at 10:00; Sat, Dec 12 at 10:00')
})

test('a repeat names its days, never its end', () => {
  assert.equal(read(date, { every: ['thursday', 'tuesday'], start: '10:00', zone: Z, to: '2027-03-31' }), 'Tuesdays and Thursdays at 10:00')
  assert.equal(read(date, { every: ['saturday'] }), 'Saturdays')
  assert.equal(read(date, { every: ['monday', 'wednesday', 'friday'], start: '18:00', zone: Z }), 'Mon, Wed and Fri at 18:00')
  assert.equal(read(date, { every: ['monday', 'tuesday', 'wednesday', 'thursday'], start: '08:00', zone: Z }), 'Mon to Thu at 8:00')
  assert.equal(read(date, { every: ['friday', 'monday', 'tuesday', 'wednesday', 'sunday'] }), 'Mon to Wed, Fri and Sun')
  assert.equal(read(date, { every: weekdays, start: '07:00', zone: Z }), 'Weekdays at 7:00')
  const weekends = { every: ['sunday', 'saturday'], start: '10:00', end: '13:00', zone: Z }
  assert.equal(read(date, weekends), 'Weekends at 10:00')
  assert.equal(full(date, weekends), 'Weekends · 10:00 to 13:00')
  assert.equal(read(date, { every: [...weekdays, 'saturday', 'sunday'], start: '11:00', zone: Z, from: '2026-11-01' }), 'Every day at 11:00')
  assert.equal(full(date, { every: ['friday'], start: '22:00', end: '02:00', zone: Z }), 'Fridays · 22:00 to 2:00')
})

test('a repeat whose first day is after today says when it starts', () => {
  const may = { every: ['saturday'], from: '2027-05-01', start: '10:00', end: '13:00', zone: Z }
  assert.equal(read(date, may), 'Saturdays at 10:00 from May 1')
  assert.equal(full(date, may), 'Saturdays · 10:00 to 13:00 from May 1')
  // Its first day is the first of its weekdays from its from: Wednesday 28 April starts on Saturday 1 May.
  assert.equal(read(date, { ...may, from: '2027-04-28' }), 'Saturdays at 10:00 from May 1')
  assert.equal(full(date, { every: ['saturday'], from: '2027-06-12' }), 'Saturdays from June 12')
  assert.equal(read(date, { every: ['saturday'], from: '2027-11-20', to: '2028-03-25' }), 'Saturdays from Nov 20, 2027')
  assert.equal(read(date, { every: [...weekdays, 'saturday', 'sunday'], start: '11:00', zone: Z, from: '2026-12-01' }), 'Every day at 11:00 from Dec 1')
  // One that has started, or starts today, reads as it is.
  assert.equal(read(date, { every: ['tuesday'], from: '2026-11-17' }), 'Tuesdays')
  assert.equal(read(date, { every: ['saturday'], from: '2026-11-01', start: '10:00', zone: Z }), 'Saturdays at 10:00')
})

test('a span reads its first and last days', () => {
  assert.equal(read(date, { from: '2027-06-12', to: '2027-06-18' }), 'Jun 12 to 18')
  assert.equal(full(date, { from: '2027-06-12', to: '2027-06-18' }), 'June 12 to 18')
  assert.equal(read(date, { from: '2027-06-28', to: '2027-07-03' }), 'Jun 28 to Jul 3')
  assert.equal(read(date, { from: '2026-12-28', to: '2027-01-03' }), 'Dec 28 to Jan 3')
  assert.equal(read(date, { from: '2027-06-12', to: '2027-06-12' }), 'Jun 12')
  assert.equal(full(date, { from: '2026-12-05', to: '2026-12-07', start: '09:00', end: '14:00', zone: Z }), 'December 5 to 7 · 9:00 to 14:00')
})

test('a date shows its year only when it is a year or more from today', () => {
  assert.equal(read(date, { on: '2027-11-16' }), 'Tue, Nov 16')
  assert.equal(read(date, { on: '2027-11-17' }), 'Wed, Nov 17, 2027')
  assert.equal(full(date, { on: '2028-01-04', start: '16:00', zone: Z }), 'Tuesday, January 4, 2028 · 16:00')
  assert.equal(read(date, { from: '2027-11-10', to: '2027-11-20' }), 'Nov 10 to 20, 2027')
  assert.equal(read(date, { from: '2027-12-28', to: '2028-01-03' }), 'Dec 28, 2027 to Jan 3, 2028')
  assert.equal(read(date, { on: '2025-11-17' }), 'Mon, Nov 17, 2025')
})

test('a price reads in its currency, an hour where it is per hour, and each where it is for one spot', () => {
  const field: Field = { type: 'price', hourly: true }
  assert.equal(read(field, { amount: '40', currency: 'USD' }), '$40')
  assert.equal(read(field, { amount: '18', currency: 'EUR', per: 'hour' }), '€18 an hour')
  assert.equal(read(field, { amount: '18.5', currency: 'EUR' }), '€18.50')
  assert.equal(read(field, { amount: '12.345', currency: 'GBP' }), '£12.345')
  assert.equal(read(field, { amount: '1300', currency: 'MXN' }), 'MX$1,300')
  assert.equal(read(field, { amount: '1500', currency: 'JPY' }), '¥1,500')
  // A field as ask gives it knows whether its price is for one spot: the knitter's listing may hold spots.
  const knitter = ask(K, 'knitter').find((f) => f.name === 'price')!
  assert.equal(knitter.each, true)
  assert.equal(read(knitter, { amount: '25', currency: 'EUR' }), '€25 each')
  assert.equal(read(knitter, { amount: '30', currency: 'EUR', per: 'hour' }), '€30 an hour each')
  const client = ask(K, 'client').find((f) => f.name === 'price')!
  assert.equal(client.each, undefined)
  assert.equal(full(client, { amount: '25', currency: 'EUR' }), '€25')
})

test('the other types read in plain words', () => {
  assert.equal(read({ type: 'number', unit: 'years' }, { from: '9', to: '11' }), '9 to 11 years')
  assert.equal(read({ type: 'number', unit: 'years' }, { from: '18' }), '18 years or more')
  assert.equal(read({ type: 'number', unit: 'hours' }, '1'), '1 hour')
  assert.equal(read({ type: 'number', unit: 'square-metres' }, '1300'), '1,300 square metres')
  assert.equal(read({ type: 'number' }, { to: '4' }), 'Up to 4')
  assert.equal(read({ type: 'number', several: true }, [{ from: '3', to: '5' }, { from: '9', to: '11' }]), '3 to 5 and 9 to 11')
  assert.equal(read(knitting.listing.age!, [{ from: '2', to: '10' }, { to: '1' }]), '2 to 10 years and up to 1 year')
  assert.equal(read(knitting.listing.age!, [{ to: '1' }, { from: '1' }]), 'Up to 1 year and 1 year or more')
  // A place reads as its numbers, in a line and in full.
  assert.equal(read({ type: 'place', several: true }, [{ ...madrid, radiusKm: 1 }, { ...madrid, radiusKm: 0 }]), 'Around 40.4168, -3.7038, 1 km; 40.4168, -3.7038')
  assert.equal(full({ type: 'place' }, madrid), 'Around 40.4168, -3.7038, 5 km')
  assert.equal(read(knitting.listing.languages!, ['es', 'en', 'pt']), 'Spanish, English and Portuguese')
  assert.equal(read(knitting.listing.size!, ['xl']), 'XL')
  assert.equal(read(knitting.listing.handover!, ['in-person']), 'In person')
  // A value's words and a label read as inside a sentence, with a capital first or alone; a name or an abbreviation keeps its own.
  assert.equal(read({ type: 'choice', values: ['weekly', 'every-two-weeks'], several: true }, ['weekly', 'every-two-weeks']), 'Weekly and every two weeks')
  assert.equal(read(knitting.listing.handover!, ['shipped', 'in-person']), 'Shipped and in person')
  assert.equal(read(knitting.listing.size!, ['m', 'xl']), 'M and XL')
  assert.equal(read({ type: 'text', several: true }, ['merino', 'alpaca']), 'merino and alpaca')
  const help = { type: 'choice' as const, several: true as const, values: ['food', 'events', 'farm', 'building'], ask: { labels: { food: 'food banks', events: 'community events', farm: 'farm work, crops and land', building: 'building and repairs' } } }
  assert.equal(read(help, ['food']), 'Food banks')
  assert.equal(read(help, ['events', 'food']), 'Community events and food banks')
  // When any answer's words hold a comma or "and", the list joins with semicolons, so each answer stays whole.
  assert.equal(read(help, ['building', 'farm']), 'Building and repairs; farm work, crops and land')
  assert.equal(read(help, ['food', 'building']), 'Food banks; building and repairs')
  assert.equal(read({ type: 'text', several: true }, ['Gas Safe, level 2', 'Part P']), 'Gas Safe, level 2; Part P')
  assert.equal(read({ type: 'number', several: true, unit: 'square-metres' }, ['1300', '2000']), '1,300 square metres and 2,000 square metres')
  assert.equal(read({ type: 'photo', several: true }, [photo.sha256]), '1 photo')
  assert.equal(read({ type: 'link' }, 'https://example.com'), 'https://example.com')
})

// Question 4: what does this category ask this role?

test("a category asks a role its fields in order: title, description, the preview, the rest, each after the fields its when names, then contact", () => {
  assert.deepEqual(ask(K, 'knitter').map((f) => f.name), ['title', 'description', 'kind', 'photos', 'price', 'wearer', 'size', 'age', 'chest', 'footLength', 'yarns', 'deposit', 'spots', 'days', 'handover', 'area', 'meet', 'shipsTo', 'languages', 'shop', 'contact'])
  assert.deepEqual(ask(K, 'client').map((f) => f.name), ['title', 'description', 'kind', 'price', 'wearer', 'size', 'age', 'chest', 'footLength', 'yarns', 'due', 'handover', 'area', 'meet', 'languages', 'contact'])
  // Title, then description, come first even where the preview names description later, or the file holds it later.
  const late = { ...knitting, preview: ['kind', 'description'], listing: { kind: knitting.listing.kind!, description: knitting.listing.description! } }
  assert.deepEqual(loadGiven({ ...files, categories: [late] }).ask(K, 'client').map((f) => f.name), ['title', 'description', 'kind', 'contact'])
  // A category with no description still asks its title first.
  const bare = { ...knitting, preview: undefined, listing: { kind: knitting.listing.kind! } }
  assert.deepEqual(loadGiven({ ...files, categories: [bare] }).ask(K, 'client').map((f) => f.name), ['title', 'kind', 'contact'])
  assert.deepEqual(ask(K, 'client', 'review', 'knitter').map((f) => f.name), ['subject', 'listing', 'score', 'text', 'onTime', 'daysLate', 'again'])
  assert.deepEqual(ask(K, 'knitter', 'review', 'client').map((f) => f.name), ['subject', 'listing', 'score', 'text', 'paid', 'again'])
  assert.deepEqual(ask(K, 'knitter', 'report').map((f) => f.name), ['subject', 'text'])
  assert.throws(() => categories.ask(K, 'seller'), { message: 'seller is not a role in knitting: its roles are knitter, client' })
})

test("each field comes with its words: the role's, or else the field's, or else its label, or else its name in words", () => {
  const by = (role: string, kind = 'listing', about?: string) => Object.fromEntries(ask(K, role, kind, about).map((f) => [f.name, f]))
  const knitter = by('knitter')
  const client = by('client')
  assert.equal(knitter.area!.question, 'Where can you hand work over?')
  assert.deepEqual(knitter.area!.start, { radiusKm: 10 })
  assert.equal(client.area!.question, 'Where do you live?')
  assert.equal(client.area!.hint, 'Your neighbourhood and town, never your door.')
  assert.deepEqual(client.area!.start, { radiusKm: 1 })
  assert.equal(knitter.shipsTo!.label, 'Ships to')
  assert.equal(client.footLength!.label, 'Foot length')
  assert.equal(client.footLength!.question, 'Foot length')
  assert.deepEqual(client.footLength!.start, { range: false })
  assert.deepEqual(knitter.age!.start, { range: true })
  assert.deepEqual(client.age!.start, { range: false })
  assert.equal(client.chest!.hint, 'Round its widest part, in centimetres.')
  assert.deepEqual(client.due!.start, { way: 'day', hours: false })
  // A start merges, key by key: the role's over the field's, the field's over the type's own.
  assert.deepEqual(knitter.meet!.start, { way: 'from-to', hours: true })
  assert.deepEqual(client.meet!.start, { way: 'day', hours: true })
  // A price opens per hour where the role's start says so, or else as a total.
  assert.deepEqual(knitter.price!.start, { per: 'hour' })
  assert.deepEqual(client.price!.start, {})
  assert.deepEqual(knitter.deposit!.start, {})
  // A role may have its own label; the field's is the fallback.
  assert.equal(client.price!.label, 'Budget')
  assert.equal(knitter.price!.label, 'Price')
  assert.equal(client.yarns!.question, 'Yarns')
  assert.equal(knitter.description!.question, 'What do you knit, and how?')
  assert.equal(knitter.description!.ask!.long, true)
  assert.equal(knitter.contact!.question, 'How can people reach you outside Forest?')
  assert.equal(client.title!.label, 'Title')
  assert.equal(client.title!.question, 'What is it, in a few words?')
  assert.equal(client.title!.hint, "What someone would search for, such as Levi's 501 jeans or Tennis for beginners.")
  assert.equal(client.title!.ask!.long, undefined)
  assert.deepEqual(client.size!.choices!.slice(0, 2), [{ value: 'xs', label: 'XS' }, { value: 's', label: 'S' }])
  assert.deepEqual(client.handover!.choices, [{ value: 'in-person', label: 'In person' }, { value: 'shipped', label: 'Shipped' }])
  // A picker never shows a lower-case label: each choice reads as if it stood alone.
  assert.deepEqual(client.wearer!.choices!.at(-1), { value: 'children', label: 'Children and babies' })
  assert.deepEqual(client.languages!.choices!.find((c) => c.value === 'es'), { value: 'es', label: 'Spanish' })
  assert.equal(client.languages!.choices!.length, Object.keys(lists.languages).length)
  assert.equal(client.kind!.takes, 'a list of one or more, each different, each one of jumper, cardigan, scarf, hat, socks')
  assert.equal(client.kind!.several, true)
  assert.deepEqual(client.size!.when, knitting.listing.size!.when)
  assert.equal(by('client', 'review', 'knitter').again!.label, 'Again')
  assert.equal(by('knitter', 'review', 'client').paid!.question, 'Did they pay as agreed?')
})

test("previewOf gives a category's preview, or else price, then its place fields, of those it has", () => {
  assert.deepEqual(previewOf(knitting), knitting.preview)
  const { preview: _preview, ...none } = knitting
  assert.deepEqual(previewOf(none), ['price', 'area'])
})

test("labelOf and valuesOf give a choice's values and how each reads, as ask's choices do", () => {
  assert.equal(labelGiven, labelOf)
  assert.equal(valuesGiven, valuesOf)
  const client = Object.fromEntries(ask(K, 'client').map((f) => [f.name, f]))
  for (const name of ['kind', 'size', 'wearer', 'languages']) {
    const field = knitting.listing[name]!
    assert.deepEqual(valuesOf(field, lists).map((value) => ({ value, label: labelOf(field, value, lists) })), client[name]!.choices)
  }
  assert.equal(labelOf(knitting.listing.wearer!, 'children', lists), 'Children and babies')
  assert.equal(labelOf(knitting.listing.wearer!, 'children', lists, false), 'children and babies')
  assert.equal(labelOf(knitting.listing.languages!, 'es', lists), 'Spanish')
  assert.deepEqual(valuesOf({ type: 'text' }, lists), [])
})

test('the shared fields are types, a name in words reads as people write it, and every shared field has a label', () => {
  for (const fields of Object.values(SHARED)) for (const field of Object.values(fields)) assert.ok(field.ask?.label)
  assert.equal(nameWords('footLength'), 'Foot length')
  assert.equal(nameWords('taughtIn'), 'Taught in')
  assert.equal(nameWords('size2'), 'Size 2')
})

// Last: it makes again every call the tests above made.
test('the browser entry answers every call with code from strings disallowed, as a strict content security policy does', () => {
  const run = spawnSync(process.execPath, ['--disallow-code-generation-from-strings', fileURLToPath(new URL('browser.ts', import.meta.url))], {
    input: JSON.stringify({ files, cases: calls }),
    encoding: 'utf8',
  })
  assert.equal(run.status, 0, run.stderr)
  assert.ok(calls.length > 200)
  const expected = calls.map(([method, ...args]) => (categories[method] as (...a: unknown[]) => unknown)(...args))
  assert.deepEqual(JSON.parse(run.stdout), JSON.parse(JSON.stringify(expected)))
})
