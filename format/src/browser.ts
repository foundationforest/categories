// The browser entry: the categories from their files, given as data, for a page that cannot read files
// and whose content security policy forbids eval. It imports only categories.ts, which imports nothing,
// and answers as the Node entry (index.ts) does: both are categories.ts.

import { fromFiles, type Categories, type Files } from './categories.ts'

export {
  CONNECT_BODY, FIELD_TYPES, HANDSHAKE, PEOPLE, SHARED, TAP_BODY, UNITS, WAYS, WEEKDAYS, checkConnect, labelOf, nameWords, previewOf, valuesOf, wordsOf,
  type Ask, type Asked, type Categories, type Category, type ConnectMessage, type DateValue, type Directory, type Field, type FieldType, type Fields, type Files, type Kind, type Lists, type Named,
  type NumberValue, type Options, type People, type PlaceValue, type PriceValue, type Role, type Start, type Status, type Tap, type Unit, type Way, type Weekday, type Words,
} from './categories.ts'

/** The categories in `files`: directory.json, labels.json, lists.json, and the category file of each category the directory lists. */
export function loadCategories(files: Files): Categories {
  return fromFiles(files)
}
