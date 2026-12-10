// The Node entry: the categories read from a checkout of foundationforest/categories, the directory, the
// labels, the shared lists and each category file, with the four answers and checkConnect (categories.ts says each).
// Everything is read once, when the checkout loads, and nothing over the network.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fromFiles, type Categories, type Category, type Directory, type Lists } from './categories.ts'

export {
  CONNECT_BODY, FIELD_TYPES, HANDSHAKE, PEOPLE, SHARED, TAP_BODY, UNITS, WAYS, WEEKDAYS, checkConnect, labelOf, nameWords, previewOf, valuesOf, wordsOf,
  type Ask, type Asked, type Categories, type Category, type ConnectMessage, type DateValue, type Directory, type Field, type FieldType, type Fields, type Kind, type Lists, type Named,
  type NumberValue, type Options, type People, type PlaceValue, type PriceValue, type Role, type Start, type Status, type Tap, type Unit, type Way, type Weekday, type Words,
} from './categories.ts'

/** The checkout this package sits in: src/ and dist/ are in format/, which is in the checkout. */
const HERE = fileURLToPath(new URL('../../', import.meta.url))

/** The categories in the checkout at `dir`, by default the one this package sits in. */
export function loadCategories(dir: string = HERE): Categories {
  const read = (path: string): unknown => JSON.parse(readFileSync(join(dir, path), 'utf8'))
  const directory = read('directory.json') as Directory
  const labels = read('labels.json') as string[]
  const lists = read('lists.json') as Lists
  const categories = directory.categories.map(({ name }) => read(`categories/${name}.json`) as Category)
  return fromFiles({ directory, labels, lists, categories })
}
