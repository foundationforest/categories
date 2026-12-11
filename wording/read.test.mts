// wording's read on the test category, format/test/knitting.json: how an answer reads in plain English, as
// a line or in full. Words for a screen, not part of the format: a program may say the same its own way.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { loadCategories, type Asked, type Category, type Field, type Named } from '../format/src/browser.ts'
import { read as readWith, wordsOf } from './read.mts'

const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const knitting: Category = json('../format/test/knitting.json')
const lists = json('../lists.json')
const { name, summary, description, status, icon, roles } = knitting
const categories = loadCategories({
  directory: { people: json('../directory.json').people, categories: [{ name, summary, description, status, icon, roles }] },
  labels: ['people', 'knitting/knitter', 'knitting/client'],
  lists,
  categories: [knitting],
})
const ask = (label: string) => categories.ask(label)
const today = { today: '2026-11-17' }
const read = (field: Field | Asked, value: unknown) => readWith(field, value, lists, today)
const full = (field: Field | Asked, value: unknown) => readWith(field, value, lists, { ...today, full: true })

const date: Named = { name: 'when', type: 'date' }
const dates: Named = { name: 'days', type: 'date', several: true }
const Z = 'Europe/Madrid'
const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
const madrid = { lat: '40.4168', lon: '-3.7038', radiusKm: 5 }
const photo = '04ea806c667cd600b86061122fb9a7192c76405d58e14d63d29c51825dc7ec86'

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
  const knitter = ask('knitting/knitter').find((f) => f.name === 'price')!
  assert.equal(knitter.each, true)
  assert.equal(read(knitter, { amount: '25', currency: 'EUR' }), '€25 each')
  assert.equal(read(knitter, { amount: '30', currency: 'EUR', per: 'hour' }), '€30 an hour each')
  const client = ask('knitting/client').find((f) => f.name === 'price')!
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
  // A field several for some roles only reads one answer or a list alike.
  assert.equal(read({ name: 'size', ...knitting.listing.size! }, 'm'), 'M')
  assert.equal(read({ name: 'size', ...knitting.listing.size! }, ['s', 'm']), 'S and M')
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
  assert.equal(read({ type: 'photo', several: true }, [photo]), '1 photo')
  assert.equal(read({ type: 'link' }, 'https://example.com'), 'https://example.com')
})

test('a value reads as words: hyphens as spaces, a capital first', () => {
  assert.equal(wordsOf('in-person'), 'In person')
  assert.equal(wordsOf('every-two-weeks'), 'Every two weeks')
})
