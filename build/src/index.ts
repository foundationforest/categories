// The Node entry: the markets read from a checkout of foundationforest/markets, the directory, the
// labels, the shared lists and each market file, with the four answers and checkConnect (markets.ts says each).
// Everything is read once, when the checkout loads, and nothing over the network.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fromFiles, type Directory, type Lists, type Market, type Markets } from './markets.ts'

export {
  CONNECT_BODY, HANDSHAKE, PEOPLE, PIECES, SHARED, TAP_BODY, UNITS, WAYS, WEEKDAYS, checkConnect, labelOf, nameWords, previewOf, valuesOf, wordsOf,
  type Ask, type Asked, type ConnectMessage, type DateValue, type Directory, type Field, type Fields, type Kind, type Lists, type Market, type Markets, type Named,
  type NumberValue, type Options, type People, type Piece, type PlaceValue, type PriceValue, type Role, type Start, type Status, type Tap, type Unit, type Way, type Weekday, type Words,
} from './markets.ts'

/** The checkout this package sits in: src/ and dist/ are in build/, which is in the checkout. */
const HERE = fileURLToPath(new URL('../../', import.meta.url))

/** The markets in the checkout at `dir`, by default the one this package sits in. */
export function loadMarkets(dir: string = HERE): Markets {
  const read = (path: string): unknown => JSON.parse(readFileSync(join(dir, path), 'utf8'))
  const directory = read('directory.json') as Directory
  const labels = read('labels.json') as string[]
  const lists = read('build/lists.json') as Lists
  const markets = directory.markets.map(({ name }) => read(`markets/${name}.json`) as Market)
  return fromFiles({ directory, labels, lists, markets })
}
