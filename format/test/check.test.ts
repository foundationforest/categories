// format/check.sh's check, scripts/check.ts, on checkouts made for each case from the test category,
// knitting.json, with this checkout's lists.json, format/category.schema.json and format/icons.json
// unless a case gives its own; and, for the rules that a shared list, labels.json and a category live
// on main only grow, a copy of main made the same way. A checkout made here has no directory and no
// labels.json unless a case gives one, so one whose categories all pass fails only with the directory
// files and labels.json stale.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { FIELD_TYPES, UNITS } from '../src/categories.ts'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const json = (path: string) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'))
const knitting = JSON.parse(readFileSync(new URL('knitting.json', import.meta.url), 'utf8'))
/** A copy of the test category to change, by another name if given. Only the test category keeps its icon, since no two categories share one. */
const copy = (name = 'knitting'): any => {
  const category = { ...structuredClone(knitting), name }
  if (name !== knitting.name) delete category.icon
  return category
}

/** labels, when given, are written as labels.json: a list as the check writes one, or text as it is. */
type Checkout = { categories: any[]; lists?: object; schema?: object; labels?: string[] | string }

/** What the check prints for `checkout`, compared with `main` when given, and the directory it writes. */
const run = (checkout: Checkout, main?: Checkout) => {
  const dirs: string[] = []
  const make = ({ categories, lists = json('lists.json'), schema = json('format/category.schema.json'), labels }: Checkout) => {
    const dir = mkdtempSync(join(tmpdir(), 'categories-'))
    dirs.push(dir)
    for (const path of ['format', 'categories']) mkdirSync(join(dir, path))
    writeFileSync(join(dir, 'lists.json'), JSON.stringify(lists))
    writeFileSync(join(dir, 'format/category.schema.json'), JSON.stringify(schema))
    writeFileSync(join(dir, 'format/icons.json'), JSON.stringify(json('format/icons.json')))
    for (const category of categories) writeFileSync(join(dir, `categories/${category.name}.json`), JSON.stringify(category))
    if (labels !== undefined) writeFileSync(join(dir, 'labels.json'), typeof labels === 'string' ? labels : labelsText(labels))
    return dir
  }
  try {
    const dir = make(checkout)
    const script = fileURLToPath(new URL('../scripts/check.ts', import.meta.url))
    const args = ['--disable-warning=ExperimentalWarning', script, dir, ...(main ? [make(main)] : [])]
    const { status, stdout, stderr } = spawnSync(process.execPath, args, { encoding: 'utf8' })
    const read = (path: string) => (existsSync(join(dir, path)) ? readFileSync(join(dir, path), 'utf8') : undefined)
    return { status, stdout, stderr, directory: read('directory.json'), md: read('directory.md'), labels: read('labels.json') }
  } finally {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
  }
}
/** labels.json as the check writes it. */
const labelsText = (labels: string[]) => `${JSON.stringify(labels, null, 2)}\n`
/** What the check says of one category, the test category changed as given. */
const said = (change: (category: any) => void) => {
  const category = copy()
  change(category)
  return run({ categories: [category] }).stderr
}
const of = (...lines: string[]) => ['categories/knitting.json:', ...lines.map((line) => `  - ${line}`), ''].join('\n')

const directoryStale = 'directory.json:\n  - was stale: rewritten from the category files; commit it\ndirectory.md:\n  - was stale: rewritten from the category files; commit it\n'
const labelsStale = '  - was stale: rewritten, each label kept and each new one added; commit it\n'
const stale = `${directoryStale}labels.json:\n${labelsStale}`
const closing = 'A category live on main only grows: one that must break becomes a new category, with a new name.\n'

test('the test category passes, and the directory holds what a list of categories shows', () => {
  const plain = { ...copy('weaving'), status: 'beta', summary: 'Weavers weave cloth to order' }
  delete plain.description
  const ran = run({ categories: [copy(), plain] })
  assert.equal(ran.stderr, stale)
  const listed = JSON.parse(ran.directory!).categories
  const { summary, description, roles } = knitting
  assert.deepEqual(listed[0], { name: 'knitting', summary, description, status: 'live', icon: 'yarn', roles })
  // With no icon and no description, the directory leaves them out.
  assert.deepEqual(Object.keys(listed[1]), ['name', 'summary', 'status', 'roles'])
  // People, beside the categories, with its name and words.
  const people = JSON.parse(ran.directory!).people
  assert.deepEqual(people, json('directory.json').people)
  assert.deepEqual(Object.keys(people), ['name', 'summary', 'description'])
  assert.equal(people.name, 'people')
  const lines = ran.md!.split('\n')
  assert.ok(lines.includes(`People, \`people\`: ${people.summary} ${people.description}`))
  assert.ok(lines.includes(`- [\`knitting\`](categories/knitting.json) (live): ${summary} ${description} Roles: knitter (offers), client (requests).`))
  assert.ok(lines.includes('- [`weaving`](categories/weaving.json) (beta): Weavers weave cloth to order. Roles: knitter (offers), client (requests).'))
})

test("no category is named people, People's label", () => {
  assert.equal(run({ categories: [{ ...copy('people'), status: 'beta' }] }).stderr, 'categories/people.json:\n  - /name: "people" is People\'s label, the profile in no category, so no category takes it\n')
})

test('the shortest category file is names and types', () => {
  const shortest = { name: 'knitting', summary: 'Knitters knit clothes to order.', status: 'beta', roles: [{ role: 'knitter', listings: 'offers' }], listing: { description: { type: 'text' }, kind: { type: 'choice', values: ['hat'] } } }
  assert.equal(run({ categories: [shortest] }).stderr, stale)
})

test('a category says its summary and whether it is live or beta, and holds no key the format does not know', () => {
  assert.equal(said((m) => delete m.status), of('the file: "status" is missing'))
  assert.equal(said((m) => (m.status = 'alpha')), of('/status must be one of "live", "beta"'))
  assert.equal(said((m) => (m.summary = `Knitters knit ${'a'.repeat(80)}.`)), of('/summary must be at most 80 characters: an app shows it where someone picks a category'))
  assert.equal(said((m) => (m.summary = 'Knitters knit.\nTo order.')), of('/summary must be one line of text, not only spaces'))
  // A category has no number, and adds nothing to a review: its name tells it apart, and a review is the same everywhere.
  assert.equal(said((m) => (m.number = 1)), of('the file: unknown key "number"'))
  assert.equal(said((m) => (m.review = { again: { type: 'choice', values: ['yes', 'no'] } })), of('the file: unknown key "review"'))
})

test('a category may say when a handshake makes sense in it, in one line of at most 120 characters', () => {
  for (const line of [undefined, 'Shake hands before you pay a deposit.', 'a'.repeat(120), '🧶'.repeat(120)]) {
    assert.equal(said((m) => (m.handshake = line)), stale, String(line))
  }
  assert.equal(said((m) => (m.handshake = 'a'.repeat(121))), of('/handshake must be at most 120 characters: an app shows it where someone deals'))
  for (const line of ['Shake hands first.\nThen pay.', '', '   ']) assert.equal(said((m) => (m.handshake = line)), of('/handshake must be one line of text, not only spaces'), JSON.stringify(line))
})

test('each field is one of the eight types, and each rule is kept to the types it fits', () => {
  assert.equal(said((m) => (m.listing.yarns.type = 'words')), of(`/listing/yarns/type must be one of ${FIELD_TYPES.map((p) => JSON.stringify(p)).join(', ')}`))
  assert.equal(said((m) => delete m.listing.yarns.type), of('/listing/yarns: "type" is missing'))
  assert.equal(said((m) => (m.listing.yarns.description = 'The yarns.')), of('/listing/yarns: unknown key "description"'))
  assert.equal(said((m) => delete m.listing.kind.values), of('/listing/kind: "values" is missing'))
  assert.equal(
    said((m) => {
      m.listing.yarns.values = ['merino']
      m.listing.yarns.unit = 'days'
      m.listing.yarns.hourly = true
      m.listing.price.several = true
      m.listing.chest.unit = 'inches'
      m.listing.shop.several = 'yes'
    }),
    of(
      `/listing/chest/unit must be one of ${UNITS.map((u) => JSON.stringify(u)).join(', ')}`,
      '/listing/yarns: "values" is only for a choice field',
      '/listing/yarns: "unit" is only for a number field',
      '/listing/yarns: "hourly" is only for a price field',
      '/listing/price must not hold "several": a price is one answer, and another price is another listing',
      '/listing/shop/several must be true, a list of roles, or left out',
    ),
  )
})

test('a price is per hour only where its field is hourly, and opens per hour only there', () => {
  assert.equal(said((m) => (m.listing.price.per = ['hour', 'day'])), of('/listing/price: unknown key "per"'))
  assert.equal(said((m) => (m.listing.deposit.hourly = 'yes')), of('/listing/deposit/hourly must be true, or left out'))
  assert.equal(said((m) => (m.listing.deposit.ask.start = { per: 'hour' })), of('/listing/deposit/ask/start: "per" opens a price per hour, and deposit is not hourly: it takes only a price for the whole deal'))
  assert.equal(said((m) => (m.listing.price.ask.as.client.start = { per: 'day' })), of('/listing/price/ask/as/client/start/per must be "hour", or left out: a price is per hour or for the whole deal'))
})

test('several names roles of the category, and roles the field is for', () => {
  assert.equal(said((m) => (m.listing.size.several = ['knitter', 'seller'])), of('/listing/size/several: "seller" is not a role here: the roles are knitter, client'))
  assert.equal(said((m) => (m.listing.photos.several = ['client'])), of('/listing/photos/several: "client" is not a role photos is for: its roles are knitter'))
  for (const several of [[], ['knitter', 'knitter'], false, 'knitter']) assert.equal(said((m) => (m.listing.size.several = several)), of('/listing/size/several must be true, a list of roles, or left out'), JSON.stringify(several))
})

test("a choice's values are its own list, or the name of a shared list in lists.json", () => {
  assert.equal(said((m) => (m.listing.languages.values = 'tongues')), of('/listing/languages/values: "tongues" is not a list in lists.json'))
  assert.equal(said((m) => (m.listing.languages.values = [])), of('/listing/languages/values must be a list of values, or the name of a list in lists.json'))
  assert.equal(said((m) => (m.listing.languages.values = 'Languages')), of('/listing/languages/values must be a list of values, or the name of a list in lists.json'))
})

test('the shared names keep their meaning, and a category never lists the fields every entry holds', () => {
  assert.equal(said((m) => (m.listing.description = { type: 'choice', values: ['x'] })), of('/listing/description/type must be "text": description is a shared name, a listing\'s main text'))
  assert.equal(said((m) => (m.listing.description.several = true)), of('/listing/description must not hold "several": description is a shared name, and a listing holds one'))
  assert.equal(said((m) => (m.listing.price = { type: 'number' })), of('/listing/price/type must be "price": price is a shared name, the money a program sorts by'))
  assert.equal(said((m) => (m.listing.spots = { type: 'text' })), of('/listing/spots/type must be "number": spots is a shared name, how many places an offer has or how many people a request is for'))
  assert.equal(said((m) => (m.listing.spots = { type: 'number', several: true, unit: 'days' })), of('/listing/spots must not hold "several": spots is a shared name, one whole number', '/listing/spots must not hold "unit": spots is a shared name, a count of places'))
  assert.equal(said((m) => (m.listing.contact = { type: 'text' })), of('/listing: "contact" is a field every listing may hold: format/README.md defines it, and no category lists it'))
  assert.equal(said((m) => (m.listing.title = { type: 'text' })), of('/listing: "title" is a field every listing may hold: format/README.md defines it, and no category lists it'))
  // files is a name like any other: an entry names its files beside its body, never in it.
  assert.equal(said((m) => (m.listing.files = { type: 'text' })), stale)
  assert.equal(said((m) => (m.listing['start-time'] = { type: 'date' })), of('/listing: "start-time" is not a field name: a lowercase letter, then letters and digits, at most 64 characters'))
})

test('roles, when and preview name what the category has, and when never goes in a loop', () => {
  assert.equal(said((m) => (m.listing.photos.roles = ['knitter', 'seller'])), of('/listing/photos/roles: "seller" is not a role here: the roles are knitter, client'))
  assert.equal(said((m) => m.roles.push({ role: 'client', listings: 'offers' })), of('the role "client" is listed twice'))
  assert.equal(said((m) => (m.listing.chest.when = { yarns: ['merino'] })), of('/listing/chest/when: "yarns" is not a choice field in "listing"'))
  assert.equal(said((m) => (m.listing.chest.when = { kind: ['shawl'] })), of('/listing/chest/when/kind: "shawl" is not one of kind\'s values'))
  assert.equal(said((m) => (m.listing.chest.when = { languages: ['es', 'Spanish'] })), of('/listing/chest/when/languages: "Spanish" is not one of languages\'s values'))
  assert.equal(said((m) => (m.listing.colour = { type: 'choice', values: ['red'], roles: ['knitter'] }) && (m.listing.chest.when = { colour: ['red'], kind: ['jumper'] })), of('/listing/chest: its when names "colour", which is only for knitter, so its roles must be among those'))
  assert.equal(said((m) => (m.listing.kind.when = { size: ['m'] })), of('/listing: when goes in a loop (kind depends on size depends on kind), so a form cannot ask any of them first'))
  assert.equal(said((m) => (m.preview = ['kind', 'colour'])), of('/preview: "colour" is not a field in "listing": the fields are description, kind, wearer, size, age, chest, footLength, yarns, price, deposit, spots, days, due, handover, area, meet, shipsTo, languages, photos, shop'))
})

test('suggestions are checked only to be well formed: each key for the type it opens, each role and label for one the category has', () => {
  assert.equal(
    said((m) => {
      m.listing.kind.ask.long = true
      m.listing.chest.ask.labels = { '100': 'One hundred' }
      m.listing.yarns.ask.start = { radiusKm: 5 }
      m.listing.area.ask.as.client.start = { way: 'day' }
      m.listing.kind.ask.start = { per: 'hour' }
      m.listing.due.ask.start = { range: true, hours: true }
      m.listing.size.ask.labels.xxl = 'XXL'
      m.listing.area.ask.as.seller = { question: 'Where is your shop?' }
    }),
    of(
      '/listing/kind/ask: "long" is only for a text field',
      '/listing/kind/ask/start: "per" is only for a price field',
      '/listing/size/ask/labels: "xxl" is not one of size\'s values',
      '/listing/chest/ask: "labels" is only for a choice field',
      '/listing/yarns/ask/start: "radiusKm" is only for a place field',
      '/listing/due/ask/start: "range" is only for a number field',
      '/listing/area/ask/as: "seller" is not a role here: the roles are knitter, client',
      '/listing/area/ask/as/client/start: "way" is only for a date field',
    ),
  )
  assert.equal(said((m) => (m.listing.kind.ask.lable = 'Kind')), of('/listing/kind/ask: unknown key "lable"'))
  assert.equal(said((m) => (m.listing.area.ask.start = {})), of('/listing/area/ask/start must not be empty'))
  assert.equal(said((m) => (m.listing.meet.ask.start.way = 'monthly')), of('/listing/meet/ask/start/way must be one of "day", "from-to"'))
  assert.equal(said((m) => (m.listing.meet.ask.start.hours = 'part')), of('/listing/meet/ask/start/hours must be true, or left out'))
  assert.equal(said((m) => (m.listing.price.ask.as.client.label = '')), of('/listing/price/ask/as/client/label must be one line of text, not only spaces'))
  // A label for a value of a shared list is one of its values.
  assert.equal(said((m) => (m.listing.languages.ask.labels = { es: 'Castilian' })), stale)
})

test('an icon is one of the Phosphor icons in format/icons.json, and no two categories share one', () => {
  assert.equal(said((m) => (m.icon = 'knitting-needles')), of('/icon: "knitting-needles" is not a Phosphor icon: format/icons.json lists them'))
  const categories = [copy(), { ...copy('weaving'), icon: 'yarn' }, copy('sewing')]
  assert.equal(run({ categories }).stderr, [
    'categories/knitting.json:',
    '  - /icon: "yarn" is also the icon of weaving: no two categories share one, so a list of them tells each apart',
    'categories/weaving.json:',
    '  - /icon: "yarn" is also the icon of knitting: no two categories share one, so a list of them tells each apart',
    '',
  ].join('\n'))
})

test('lists.json holds lists of values with their words, each country a two-letter code', () => {
  const lists = json('lists.json')
  assert.equal(run({ categories: [copy()], lists: { ...lists, countries: { ...lists.countries, es: 'Spain' } } }).stderr, 'lists.json:\n  - /countries/es is not a two-letter code, as ISO 3166-1 writes one\n')
  assert.equal(run({ categories: [copy()], lists: { ...lists, Sizes: {} } }).stderr, 'lists.json:\n  - "Sizes" is not a list name: lowercase letters, digits and single hyphens\n  - /Sizes must be an object of one or more values, each with its words\n')
})

test("the schema's types and units are the package's", () => {
  const schema = json('format/category.schema.json')
  schema.$defs.field.properties.unit.enum = UNITS.filter((unit) => unit !== 'hours')
  const units = UNITS.join(', ')
  assert.equal(run({ categories: [copy()], schema }).stderr, `format/category.schema.json:\n  - its units (${units.replace(', hours', '')}) differ from the ones in src/categories.ts (${units})\n`)
})

test('a shared list only grows: its values may gain words and new values, and none goes', () => {
  const lists = json('lists.json')
  // A beta category uses the list, so only the list's own rule is said.
  const beta = { ...copy(), status: 'beta' }
  const grown = { ...lists, languages: { ...lists.languages, es: 'Castilian', tlh: 'Klingon' }, sizes: { s: 'S' } }
  assert.equal(run({ categories: [beta], lists: grown }, { categories: [beta] }).stderr, stale)
  const { es: _es, ...languages } = lists.languages
  const { sizes: _sizes, ...without } = grown
  assert.equal(run({ categories: [beta], lists: { ...lists, languages } }, { categories: [beta], lists: grown }).stderr, [
    'lists.json:',
    '  - /languages/es is gone, and on main: answers already given as es would stop fitting',
    '  - /languages/tlh is gone, and on main: answers already given as tlh would stop fitting',
    '  - /sizes is gone, and on main: answers already given from it would stop fitting',
    'A shared list only grows.',
    '',
  ].join('\n'))
  assert.equal(run({ categories: [beta], lists: without }, { categories: [beta], lists: grown }).stderr.includes('/sizes is gone'), true)
})

test('a category new here starts as beta', () => {
  const main = [copy(), { ...copy('weaving'), status: 'beta' }]
  const fresh = (name: string, status = 'beta') => ({ ...copy(name), status })
  assert.equal(run({ categories: [main[0], fresh('felting'), fresh('sewing')] }, { categories: main }).stderr, stale)
  assert.equal(run({ categories: [main[0], fresh('felting', 'live')] }, { categories: main }).stderr, 'categories/felting.json:\n  - is new and live: a category starts as beta; live is a promise made after it has been tried\n')
})

test('a beta category renamed is a new category, and its old name may go', () => {
  const main = [copy(), { ...copy('goods'), status: 'beta' }]
  assert.equal(run({ categories: [main[0], { ...copy('goods-selling'), status: 'beta' }] }, { categories: main }).stderr, stale)
})

test("labels.json holds every label there has ever been: people first, then main's, then each new here, by category name", () => {
  const knit = { ...copy(), status: 'beta' }
  const goods = { ...copy('goods'), status: 'beta' }
  // With no labels yet: people, then each category's labels by its name, A to Z, each one's roles in
  // file order, whatever order the files are given in.
  const fresh = ['people', 'goods/knitter', 'goods/client', 'knitting/knitter', 'knitting/client']
  assert.equal(run({ categories: [knit, goods] }).labels, labelsText(fresh))
  assert.equal(run({ categories: [knit, goods] }, { categories: [knit, goods] }).labels, labelsText(fresh))
  const main = { categories: [knit, goods], labels: fresh }
  // A category renamed adds its labels after main's, and its old ones stay; a role new on an old category
  // comes after every label already there too: the new ones by category name.
  const renamed = { ...copy('goods-selling'), status: 'beta' }
  const grown = { ...knit, roles: [...knit.roles, { role: 'shop', listings: 'offers' }] }
  const ran = run({ categories: [grown, renamed], labels: fresh }, main)
  assert.equal(ran.stderr, stale)
  assert.equal(ran.labels, labelsText([...fresh, 'goods-selling/knitter', 'goods-selling/client', 'knitting/shop']))
  // Current, it passes.
  assert.equal(run({ categories: [knit, goods], labels: fresh }, main).stderr, directoryStale)
  // A label on main gone here fails, and is written back where it was; one only here, not on main and
  // of no category here, is left out.
  const lost = run({ categories: [knit], labels: ['people', 'goods/knitter', 'knitting/knitter', 'knitting/client', 'felting/knitter'] }, main)
  assert.equal(lost.stderr, `${directoryStale}labels.json:\n  - "goods/client" is gone, and on main: a label stays for good, or a reported profile with it could be left out\n${labelsStale}`)
  assert.equal(lost.labels, labelsText(fresh))
  // One that is no list, such as one left mid-merge, is only stale, and written again.
  const merged = run({ categories: [knit, goods], labels: '<<<<<<< HEAD\n["people"]\n' }, main)
  assert.equal(merged.stderr, stale)
  assert.equal(merged.labels, labelsText(fresh))
  // With no copy of main, the labels here are kept, and each new one added.
  const kept = ['people', 'goods/knitter', 'knitting/knitter']
  assert.equal(run({ categories: [knit], labels: kept }).labels, labelsText([...kept, 'knitting/client']))
  // personal, People's label before it was renamed, is the one label on main that may go: people takes
  // its place, first.
  const before = { categories: [knit, goods], labels: ['personal', ...fresh.slice(1)] }
  const moved = run(before, before)
  assert.equal(moved.stderr, stale)
  assert.equal(moved.labels, labelsText(fresh))
  assert.equal(run({ categories: [knit, goods], labels: fresh }, before).stderr, directoryStale)
})

// Each case is a category of its own, named for the case, live on main unless it says otherwise, and
// changed here as the case says.

test('a category live on main may grow, and change its suggestions in any way: each of these passes', () => {
  const grown: { [name: string]: (category: any) => void } = {
    'new-field': (m) => {
      m.listing.colour = { type: 'choice', values: ['red', 'blue'] }
      m.listing.warm = { type: 'choice', values: ['yes', 'no'], when: { kind: ['jumper'] } }
    },
    'new-value': (m) => m.listing.kind.values.push('shawl'),
    'new-hourly': (m) => (m.listing.deposit.hourly = true),
    'new-role': (m) => m.roles.push({ role: 'shop', listings: 'offers' }),
    'wider-roles': (m) => {
      delete m.listing.photos.roles
      m.listing.days.roles.push('client')
    },
    'wider-when': (m) => {
      m.listing.size.when.kind.push('hat')
      delete m.listing.size.when.wearer
      delete m.listing.area.when
    },
    'own-list-to-shared': (m) => (m.listing.languages.values = Object.keys(json('lists.json').languages)),
    'words': (m) => {
      m.summary = 'Knitters knit to measure.'
      delete m.description
      m.listing.area.ask.as.client.question = 'Roughly where are you?'
      m.listing.area.ask.as.client.start.radiusKm = 2
      delete m.listing.kind.ask
      m.listing.chest.ask = { label: 'Chest size' }
      m.listing.size.ask.labels.xl = 'Extra large'
      m.listing.meet.ask.start = { way: 'day' }
      m.preview = ['description']
      m.icon = 'scissors'
      m.handshake = 'Shake hands before you send yarn.'
    },
    'order': (m) => {
      m.roles.reverse()
      m.listing = Object.fromEntries(Object.entries(m.listing).reverse())
      m.listing.kind.values.reverse()
    },
  }
  const main = Object.keys(grown).map((name) => copy(name))
  const here = Object.entries(grown).map(([name, change]) => {
    const category = copy(name)
    change(category)
    return category
  })
  // The test category's languages are the shared list; on main, this copy held them as its own.
  main[Object.keys(grown).indexOf('own-list-to-shared')]!.listing.languages.values = Object.keys(json('lists.json').languages)
  here[Object.keys(grown).indexOf('own-list-to-shared')]!.listing.languages.values = 'languages'
  // Beta on main: it may become live, change in any way, or go.
  const plain = (name: string) => ({ name, summary: 'Knitters knit to order.', status: 'beta', roles: [{ role: 'knitter', listings: 'offers' }], listing: {} })
  main.push({ ...copy('beta-to-live'), status: 'beta' }, { ...copy('beta-breaks'), status: 'beta' }, { ...copy('beta-gone'), status: 'beta' })
  here.push(copy('beta-to-live'), plain('beta-breaks'))
  assert.equal(run({ categories: here }, { categories: main }).stderr, stale)
})

test('a category live on main only grows, on its rules: each of these fails, saying what broke and why', () => {
  const posted = (kind: string, rest: string) => `${kind}s already posted ${rest} would stop fitting`
  // A role is taken away from a category with no field kept for it, so only the role is said.
  const plain = (name: string) => ({ ...copy(name), listing: { description: { type: 'text' } }, preview: undefined })
  const broken: [name: string, change: ((category: any) => void) | 'gone', messages: string[], from?: (name: string) => any][] = [
    ['gone', 'gone', ['is gone: its profiles, and all they posted, would be left with no category']],
    ['back-to-beta', (m) => (m.status = 'beta'), ['/status is beta: a live category never goes back']],
    ['role-gone', (m) => m.roles.pop(), ['/roles: "client" is gone: every client profile would be left with no role'], plain],
    ['listings-swapped', (m) => (m.roles[1].listings = 'offers'), ["/roles: client's listings are offers, and requests on main: every client profile would change what it is"]],
    ['field-gone', (m) => delete m.listing.yarns, [`/listing/yarns is gone: ${posted('listing', 'that hold yarns')}`]],
    ['type-changed', (m) => (m.listing.days = { type: 'text' }), [`/listing/days/type is text, and number on main: ${posted('listing', 'that hold days')}`]],
    ['several-added', (m) => (m.listing.shop.several = true), [`/listing/shop takes several answers, and one answer on main: ${posted('listing', 'that hold shop')}`]],
    ['several-dropped', (m) => delete m.listing.wearer.several, [`/listing/wearer takes one answer, and several answers on main: ${posted('listing', 'that hold wearer')}`]],
    ['value-gone', (m) => {
      m.listing.kind.values = m.listing.kind.values.filter((v: string) => v !== 'hat')
      m.listing.languages.values = 'languages'
    }, [`/listing/kind/values: "hat" is gone: ${posted('listing', 'whose kind holds hat')}`, `/listing/languages/values: "xx" is gone: ${posted('listing', 'whose languages holds xx')}`], (name) => {
      // On main, its languages were a list of its own, with a value the shared list lacks.
      const category = copy(name)
      category.listing.languages.values = ['es', 'en', 'xx']
      return category
    }],
    ['hourly-gone', (m) => {
      delete m.listing.price.hourly
      delete m.listing.price.ask.as.knitter.start
    }, [`/listing/price/hourly is gone: ${posted('listing', 'whose price is per hour')}`]],
    ['several-by-role', (m) => {
      m.listing.wearer.several = ['client']
      m.listing.size.several = true
      m.listing.yarns.several = ['knitter']
    }, [
      '/listing/size takes several answers in listings by client, and one answer on main: listings by client already posted that hold size would stop fitting',
      '/listing/wearer takes one answer in listings by knitter, and several answers on main: listings by knitter already posted that hold wearer would stop fitting',
      '/listing/yarns takes one answer in listings by client, and several answers on main: listings by client already posted that hold yarns would stop fitting',
    ]],
    ['unit-changed', (m) => {
      m.listing.days.unit = 'hours'
      delete m.listing.chest.unit
    }, [
      '/listing/chest/unit is none, and centimetres on main: listings already posted that hold chest would keep their number and change its meaning',
      '/listing/days/unit is hours, and days on main: listings already posted that hold days would keep their number and change its meaning',
    ]],
    ['roles-narrowed', (m) => (m.listing.yarns.roles = ['knitter']), ['/listing/yarns/roles: client is left out: listings by client already posted that hold yarns would stop fitting']],
    ['new-when', (m) => (m.listing.yarns.when = { kind: ['jumper'] }), [`/listing/yarns/when names kind, which it did not on main: ${posted('listing', 'that hold yarns, and whose kind is not jumper,')}`]],
    ['when-value-gone', (m) => (m.listing.size.when.kind = ['jumper']), [`/listing/size/when/kind: "cardigan" is gone: ${posted('listing', 'that hold size, and whose kind is cardigan,')}`]],
  ]
  const main = broken.map(([name, , , from = copy]) => from(name))
  const here = broken.flatMap(([name, change, , from = copy]) => {
    if (change === 'gone') return []
    const category = from(name)
    change(category)
    return [category]
  })
  const ran = run({ categories: here }, { categories: main })
  const expected = [
    ...broken.sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, , messages]) => `categories/${name}.json, live on main:\n${[...messages].sort().map((message) => `  - ${message}\n`).join('')}`),
    closing,
  ]
  const sorted = (text: string) => text.split(/(?=^categories\/)/m).map((block) => block.split('\n').sort().join('\n'))
  assert.deepEqual(sorted(ran.stderr), sorted(expected.join('')))
  assert.equal(ran.status, 1)
})

test('with no copy of main, nothing is compared, and with one the check says how many categories are live there', () => {
  const ran = run({ categories: [copy()] })
  assert.equal(ran.stderr, stale)
  const dir = mkdtempSync(join(tmpdir(), 'categories-'))
  const main = mkdtempSync(join(tmpdir(), 'categories-'))
  try {
    for (const at of [dir, main]) {
      for (const path of ['format', 'categories']) mkdirSync(join(at, path))
      writeFileSync(join(at, 'lists.json'), JSON.stringify(json('lists.json')))
      writeFileSync(join(at, 'categories/knitting.json'), JSON.stringify(knitting))
    }
    writeFileSync(join(dir, 'format/category.schema.json'), JSON.stringify(json('format/category.schema.json')))
    writeFileSync(join(dir, 'format/icons.json'), JSON.stringify(json('format/icons.json')))
    writeFileSync(join(dir, 'directory.json'), ran.directory!)
    writeFileSync(join(dir, 'directory.md'), ran.md!)
    writeFileSync(join(dir, 'labels.json'), ran.labels!)
    const script = fileURLToPath(new URL('../scripts/check.ts', import.meta.url))
    const check = (...args: string[]) => spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', script, dir, ...args], { encoding: 'utf8' })
    assert.equal(check().stdout, '1 category files: each passes, and directory.json, directory.md and labels.json are current\n')
    assert.equal(check(main).stdout, '1 category files: each passes, and directory.json, directory.md and labels.json are current; 1 live on main, and each only grows\n')
  } finally {
    for (const at of [dir, main]) rmSync(at, { recursive: true, force: true })
  }
})

test('check.sh stops when the commit it compares with lacks categories/, lists.json or labels.json', () => {
  // A git checkout of its own, beside a copy of check.sh, with this checkout's packages so it installs none.
  const dir = mkdtempSync(join(tmpdir(), 'categories-'))
  try {
    const here = fileURLToPath(new URL('../', import.meta.url))
    mkdirSync(join(dir, 'format'))
    copyFileSync(join(here, 'check.sh'), join(dir, 'format/check.sh'))
    cpSync(join(here, 'package-lock.json'), join(dir, 'format/package-lock.json'), { preserveTimestamps: true })
    symlinkSync(join(here, 'node_modules'), join(dir, 'format/node_modules'))
    const git = (...args: string[]) => {
      const ran = spawnSync('git', ['-C', dir, '-c', 'user.name=check', '-c', 'user.email=check@example.com', ...args], { encoding: 'utf8' })
      assert.equal(ran.status, 0, ran.stderr)
      return ran.stdout.trim()
    }
    git('init', '--quiet')
    for (const missing of ['categories', 'lists.json', 'labels.json']) {
      rmSync(join(dir, 'categories'), { recursive: true, force: true })
      mkdirSync(join(dir, 'categories'))
      writeFileSync(join(dir, 'categories/knitting.json'), JSON.stringify(knitting))
      writeFileSync(join(dir, 'lists.json'), JSON.stringify(json('lists.json')))
      writeFileSync(join(dir, 'labels.json'), labelsText(['people', 'knitting/knitter', 'knitting/client']))
      rmSync(join(dir, missing), { recursive: true })
      git('add', '--all')
      git('commit', '--quiet', '--allow-empty', '-m', `no ${missing}`)
      const commit = git('rev-parse', 'HEAD')
      const ran = spawnSync('bash', [join(dir, 'format/check.sh'), commit], { encoding: 'utf8', env: { ...process.env, CI: '' } })
      assert.equal(ran.status, 1, missing)
      assert.ok(ran.stderr.endsWith(`${commit} lacks categories/, lists.json or labels.json: live categories cannot be compared with it\n`), ran.stderr)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
