// The browser entry: the shapes from their files, given as data, for a page that cannot read files
// and whose content security policy forbids eval. It imports only shapes.ts, which imports nothing,
// and answers as the Node entry (index.ts) does: both are shapes.ts.

import { fromFiles, type Shapes, type Files } from './shapes.ts'

export {
  FIELD_TYPES, HANDSHAKE, PEOPLE, SHARED, UNITS, WAYS, WEEKDAYS, checkHandshake, checkMessage, labelOf, nameWords, previewOf, valuesOf,
  type Ask, type Asked, type Shapes, type Market, type DateValue, type Directory, type Field, type FieldType, type Fields, type Files, type Kind, type ListingAt, type Lists, type MessageBody, type Named,
  type NumberValue, type Options, type People, type PlaceValue, type PriceValue, type Role, type Start, type Status, type Subject, type Unit, type Way, type Weekday, type Words,
} from './shapes.ts'

/** The shapes in `files`: directory.json, labels.json, lists.json, and the market file of each market the directory lists. */
export function loadShapes(files: Files): Shapes {
  return fromFiles(files)
}
