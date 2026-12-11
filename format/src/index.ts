// The Node entry: the shapes read from a checkout of foundationforest/shapes, the directory, the
// labels, the shared lists and each market file, with the three answers (shapes.ts says each).
// Everything is read once, when the checkout loads, and nothing over the network.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fromFiles, type Shapes, type Market, type Directory, type Lists } from './shapes.ts'

export {
  FIELD_TYPES, HANDSHAKE, PEOPLE, SHARED, UNITS, WAYS, WEEKDAYS, checkHandshake, checkMessage, labelOf, nameWords, previewOf, valuesOf,
  type Ask, type Asked, type Shapes, type Market, type DateValue, type Directory, type Field, type FieldType, type Fields, type Kind, type ListingAt, type Lists, type MessageBody, type Named,
  type NumberValue, type Options, type People, type PlaceValue, type PriceValue, type Role, type Start, type Status, type Subject, type Unit, type Way, type Weekday, type Words,
} from './shapes.ts'

/** The checkout this package sits in: src/ and dist/ are in format/, which is in the checkout. */
const HERE = fileURLToPath(new URL('../../', import.meta.url))

/** The shapes in the checkout at `dir`, by default the one this package sits in. */
export function loadShapes(dir: string = HERE): Shapes {
  const read = (path: string): unknown => JSON.parse(readFileSync(join(dir, path), 'utf8'))
  const directory = read('directory.json') as Directory
  const labels = read('labels.json') as string[]
  const lists = read('lists.json') as Lists
  const markets = directory.markets.map(({ name }) => read(`markets/${name}.json`) as Market)
  return fromFiles({ directory, labels, lists, markets })
}
