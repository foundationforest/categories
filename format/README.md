# Format

The standard for what entries hold in every Forest category, and in People. How an entry is signed
and stored is the standards': [hosts](https://github.com/foundationforest/standards/blob/main/hosts/README.md)
for folders, entries and files,
[conversations](https://github.com/foundationforest/standards/blob/main/conversations/README.md) for
signed text, [keys](https://github.com/foundationforest/standards/blob/main/keys/README.md) for ids
and signatures, and [verifiers](https://github.com/foundationforest/standards/blob/main/verifiers/README.md)
for the proof that backs a profile id. hosts checks an entry's path and its file list; `checkEntry`,
here, checks its body.

## What it is

An entry holds answers. A category file holds rules and suggestions about them:

- A **rule** is checked, by [`check.sh`](check.sh) on a category file or by `checkEntry` on an
  entry, which refuses one that breaks it.
- A **suggestion**, under `ask` or in a category's `handshake` line, says how to ask or what to show.
  Any program may ignore it, it may change at any time, even in a live category, and no entry is
  checked against it.

A category holds the stored form: one way to write each thing. Anything that can be worked out from
it is a view, and belongs to the program that shows it; where a view would not be an exact
conversion, the entry holds what the person said. The test for anything an entry holds: would two
apps need to agree on it to read each other's entries? If not, it stays out. A category file also
holds its own words, its summary, its icon and which fields come first, since no app knows a
category by name.

## A category file

`categories/<name>.json` holds these keys and no others:

| Key | Holds |
|---|---|
| `name` | The file's name: lowercase letters, digits and single hyphens, at most 64; never `people`, People's label. |
| `summary` | What the dealing is: at most 80 characters. |
| `description` | Optional: more. |
| `status` | `beta` or `live` (Status). |
| `icon` | Optional: an icon in [`icons.json`](icons.json), no other category's, so a list tells each apart. |
| `roles` | Each `{ "role", "listings" }`, each role once: a word spelled as a name is, and `offers` or `requests`. |
| `listing` | A listing's fields, by name. |
| `preview` | Optional: the listing fields that matter first, after `title` and `description`. Left out: `price`, then the place fields, of those it has. |
| `handshake` | Optional, a suggestion: when a handshake makes sense here, at most 120 characters, since an app shows it where people deal. |

Every text a category file holds, and each value of a shared list and its words, is one line, not
only spaces. Every list it holds has one or more items, each different; a `when`, a `start` and a
role's words under `as` are never empty, and a shared list has one or more values.

A field's name is a lowercase letter, then letters and digits, at most 64; never `title` or
`contact`, which every listing may hold. Where a category has them, `description` is one text,
`price` one price and `spots` one number with no unit, since programs read them by name. The
shortest field is `{ "type": "text" }`.

A field's **rules**:

- `type`: one of the eight.
- `several`: `true` for a list of answers, or the roles that answer with one, such as `["buyer"]`,
  among the field's own. A buyer may take several sizes, but a coat has one, and a seller who
  ticked them all would match every buyer. Never on a price: another price is another listing.
- `roles`: the roles whose listings hold it, each a role of the category's. Left out: all.
- `when`: it applies only when each choice field named holds one of the values listed, such as
  `{ "kind": ["socks"] }`; its roles must be among the named field's, or it could never apply. A
  field with several answers counts when any does. Never in a loop, which no form could ask.
- `values`, only on a choice: its own list, or the name of a list in [`lists.json`](../lists.json).
- `unit`, only on a number that is a measure, an amount a program could convert: `minutes`,
  `hours`, `days`, `years`, `centimetres` or `square-metres`. A count, such as spots, names none.
- `hourly: true`, only on a price that may be per hour.

Its **suggestions**, under `ask`, are checked only for being well formed: each key on the type it
opens, each role one the category has, each label for one of the field's values.

- `label`: two or three words, for a value or a filter. Left out: the name in words.
- `question`, and a `hint`. Left out, the question is the label.
- `start`: where the input opens: a place's `radiusKm`; a date's `way`, `day` or `from-to`, and
  `hours: true`; a number's `range: true`; an hourly price's `per: "hour"`, or else a total.
- `as`: by role, its own `label`, `question`, `hint` and `start`, over the field's.
- `long: true`, on text: several lines.
- `labels`, on a choice: how its values read in a sentence, lower case but for names, such as
  `{ "xl": "XL" }`.

## The types

A listing is a JSON object of answers, by field name, any of which may be left out. A field takes
one answer, or with `several` a list of one or more, each different. Numbers, amounts and
coordinates are decimal text: a minus sign if wanted, no leading zero, and a point with digits if
wanted, such as `"2.5"`, never `"01"`, `"2."` or `"1e3"`. Only `radiusKm` is a JSON number.

`match` compares two answers of one field. An answer left out matches anything, and several match
when any pair does. Answers in two fields never pair up: Lisbon from 12 to 15 May and Porto from 16
to 19 May are two listings. How fields combine is each index's choice: one that hides a listing with
no answer checks for that itself.

**text**: the person's own words, never matched.

**choice**: one value from the field's `values`, such as a shared list, `languages` or `countries`.
A shared list's name is lowercase letters, digits and single hyphens, and each value has its words.
Each country is two capital letters, as ISO 3166-1 writes a code; that ISO 3166-1 assigns it is not
checked. Two choices match when the same.

**number**: `"10"`, or a range, `{ "from": "9", "to": "11" }`, both ends included, `from` no more
than `to`; either end may be left out, for no limit that way, but not both. Two numbers match when
they overlap.

**price**: `{ "amount": "40", "currency": "USD" }`, for the whole deal; or, where the field is
`hourly`, per hour, with `"per": "hour"`. Nothing else is per: an hour is as long for every seller,
and a day or a lesson is not. The amount is never below zero, and the currency is three capital
letters, as ISO 4217 writes a code; that ISO 4217 assigns it is not checked. In a listing by a role
spots is for, a price is for one spot. In a request, it is the most the writer would pay. Prices
match when the offer's costs no more than the request's, in the same currency and per; ones that
cannot be compared never block.

**place**: a circle, `{ "lat": "40.4342", "lon": "-3.7031", "radiusKm": 1 }`: `lat` from -90 to 90
and `lon` from -180 to 180 degrees, and `radiusKm` a whole number of kilometres from 0, within 2^53.
Radius 0 is an exact spot; any other means "in or around here". A place holds no name, which has a
language and can disagree with its coordinates. Two places match when their circles touch.

**date**: one day, `{ "on": "2026-11-24" }`; weekdays every week, `{ "every": ["monday", "thursday"] }`,
from a day and to a day if wanted; or a span, `{ "from": "2027-06-01", "to": "2027-08-31" }`, both
ends required and included. Each day is one that exists, as `YYYY-MM-DD`, and `from` is no later than
`to`; `every` is one or more weekdays, `monday` to `sunday`, each once. A date may hold hours: a
`start`, and an `end` if wanted, as `HH:MM` from `00:00` to `23:59`, on each of its days, with the
`zone` they are in, by IANA name such as `Europe/Madrid`, never by offset. A zone comes only with a
start, and an end is never the start: an end before the start runs past midnight.

```json
{ "on": "2026-12-05", "start": "10:00", "end": "13:00", "zone": "Europe/Lisbon" }
{ "every": ["saturday"], "from": "2027-05-01", "to": "2027-09-30", "start": "10:00", "zone": "Europe/Lisbon" }
```

Two dates match when they share a real moment, each read in its zone. Hours hold their start and
not their end, so 10:00 to 12:00 and 12:00 to 14:00 do not meet; a start alone is that moment. An
answer with no hours is whole days, read in the other's zone, or as plain days when neither has
one. Where the days both may hold run three weeks or less, each is compared; where they run longer,
or without end, the week of a given day among them, today by default, stands for all, since summer
time moves one zone against another.

A listing's **spots** is how many places an offer has, or how many people a request is for: one
whole number from 0 as decimal text, `"0"` when full. Spots match when the offer's are at least the
request's. Capacity has one home, whatever the category, so a booking, once there is one, counts
down one field.

**photo**: one of the files the entry names, by the SHA-256 of its bytes in lowercase hex. An entry
names its files beside its body, never in it, each `{ "sha256", "type", "size" }`, as
[hosts says](https://github.com/foundationforest/standards/blob/main/hosts/README.md#files): that
`type` is a media type, never a field's. So `checkEntry` takes the list as an argument of its own,
and `files` is a field name like any other. **link**: a web address, `https://` or `http://`, then
a host, with no spaces. Neither is matched.

## What entries hold

Each entry sits at `<kind>/<id>` in the folder of the profile that wrote it, so the profile it is
about cannot erase it. Its body is a JSON object:

| Kind | Fits in | Says | Its body may hold |
|---|---|---|---|
| listing | a category profile | an offer or a request, as the role's `listings` says | the category's fields, `title`, `contact` |
| review | a category profile | how a deal with its subject went | `subject`, `listing`, `score`, `text`, `handshake` |
| report | any profile | "This profile is fake or a scam." | `subject`, `text`, `handshake` |
| connection | People | "We know each other." | `subject` |

`checkEntry` refuses a kind where it does not fit, and a field not in its row. A review, a report
and a connection must hold `subject`; anything else may be left out. A review is the same in every
category: a category adds nothing to it. A body is JSON as hosts stores it, and `checkEntry` refuses
what hosts would: half of a surrogate pair alone in text, a number that is not whole or is beyond
2^53, a hole in a list, an object that is not plain, and anything undefined.

A listing's `title` says what it is in a few words: one line of at most 60 characters, counted as
characters, so a card, a message or a search result shows it whole. Its `contact` is how to reach
the writer outside Forest, as text.

`subject` names the profile an entry is about, by one key: `{ "profileId": "<profile id>" }` for a
verified profile, or `{ "folder": "<folder id>" }` for one with no verification. Both are 32 bytes in
base58 and look alike, so the key says which; a profile id spells a number below BN254's `r`, as
[keys](https://github.com/foundationforest/standards/blob/main/keys/README.md#the-profile-id) writes
one. An index counts by the profile id, which only a verification proof backs; a folder, which
anyone can make, only stands in.

In a review, `listing` is the deal's listing, `{ "folder": "<folder id>", "id": "<id>" }`: the folder
it is in, and its id there, the one path segment after `listing/`, as hosts spells one. It may be the
writer's own: a seller reviewing a buyer names the seller's listing. `score` is a number from `"1"`
to `"10"`, at most one decimal; `text` is the writer's words.

## People and connections

People is each person's one profile in no category, where they connect with
people they know: trust is about a person, not a role, so it lives here, while ratings stay in a
category and are about skill. [`directory.json`](../directory.json) holds its name and words, beside
the categories. It holds connections and reports, and nothing else. A connection holds its subject
alone: what one person calls the other stays out of it.

## The handshake

A review or a report is its writer's word, and anyone can write one about any profile. A handshake
is the subject's word: one signed line, given to the person it deals with, that says it is dealing
with them. A review or a report that carries one comes from someone the subject dealt with, not from
a stranger.

It is signed text, as conversations frames it: three blocks, each its length in 4 bytes, big-endian,
then its bytes: the text, canonical as hosts writes an entry's, an empty block, and a signature of
the first two by an access key of the giver's. Its text holds these five fields and no other:

```json
{ "v": 1, "folder": "<the giver's folder id>", "key": "<the access key's id>", "time": 1764590400000, "handshake": { "folder": "<the receiver's folder id>" } }
```

`v` is 1. `key` is 32 lowercase hex characters. `time` is whole milliseconds since 1970, the
giver's. `handshake` says whom it is for, shaped as a subject; never the giver's own folder, since
no one deals with themselves. Every
kind of text the standards sign keeps a field no other has, an entry `path`, an item `address`, a
request `request`; a handshake's is `handshake`, so text signed as one never reads as another.

A review or a report carries the one its subject gave its writer, as `handshake`: the bytes exactly
as signed, in base64url without padding. The app attaches it, so `ask` never lists it. `checkEntry`
checks it last, as far as needs no key: the bytes, the five fields so spelled, a signature that is
not empty, a receiver that is not the giver's folder, and, where the subject is a folder, that the
giver's folder is it. `checkHandshake` checks the same of one on its own. How a handshake travels,
and where an app keeps one, are not this page's.

## What each index checks

What needs a key, or other entries, is each index's:

- A handshake counts as an entry signed by its key would, by hosts'
  [Which entry counts](https://github.com/foundationforest/standards/blob/main/hosts/README.md#which-entry-counts),
  its signature checked by keys'
  [`check`](https://github.com/foundationforest/standards/blob/main/keys/README.md#signatures).
- Its giver is the subject: where the subject is a profile id, a profile id the giver's folder
  shows, by a verification proof under a verifier key the index trusts. A folder can show several.
- It is for the entry's writer: the writer's folder, or a profile id that folder shows.
- One handshake stands behind one review and one report. Whether an entry with no handshake counts
  is the index's call: this page never requires one.
- How many entries one writer may count toward one subject is the index's call too.
- An entry whose subject is its own writer, by folder or by profile id, is refused.
- A review's subject is a profile in the writer's category, and its listing belongs to the subject
  or the writer, in the review's category.
- A connection's subject is a People profile, which an entry cannot show, and a connection counts
  only when both people hold one about each other.

## Labels

Each profile has a label: `<category>/<role>`, or `people` for People. [`labels.json`](../labels.json)
lists every label there has ever been: `people`, then each `<category>/<role>` in the order added,
the new ones of a change by category name, A to Z, each category's roles in file order. It is for
adding up what was said of a person across all their profiles, so it keeps a renamed or removed
category's labels: one left out would leave a reported profile out.

## Status

A category starts as beta, and `check.sh` fails on one new against main and already live. A beta
category may change in any way. Once live, it never goes back, and only grows on its rules
(Promise 1): against main, `check.sh` fails on the category gone; a role gone, or its `listings`
changed; a field gone; its type, unit or `several` changed, for any role; a value or `hourly`
gone; its `roles` narrowed; or a `when` added or narrowed. A live category that must break becomes
a new category, with a new name.

## From a program

`format/` is a private npm package, `@foundationforest/categories`. Link it from a categories
checkout (`"file:../categories/format"`) after `npm ci && npm run build` there. It has no
dependencies: `categories.ts` imports nothing, the browser entry imports only it, and the Node
entry adds Node's own `fs`, `path` and `url`. It makes no code from strings, so it runs where a
content security policy forbids eval.

```ts
import { PEOPLE, checkHandshake, labelOf, loadCategories, valuesOf } from '@foundationforest/categories'

const categories = loadCategories() // the checkout it sits in, or loadCategories(dir)
categories.checkEntry('knitting/client', 'listing', body, files) // null, or why it does not fit
categories.checkEntry(PEOPLE, 'connection', { subject: { folder } })
categories.ask('knitting/client') // a listing's fields to ask, in order; ask(label, 'review') a review's
categories.match(field, a, b) // a is the offer's
categories.labels // labels.json
checkHandshake(bytes) // one handshake on its own: null, or why it is none
valuesOf(field, categories.lists) // a choice's values
labelOf(field, 'es', categories.lists) // "Spanish"
```

`checkEntry` answers with the first thing that does not fit, in plain words. `ask` gives the fields
a role answers, in order: `title`, `description`, the preview, then the rest as the file has them,
each after the fields its `when` names, `contact` last. Each comes with its rules and its name; its
`label` and `question`, the role's or else the field's, and a `hint`; its `start`, merged key by key,
the role's over the field's over the type's own (a place at 5 km, a date as a day with no hours, a
number as one, a price as a total); a choice's `choices`, each value with how it reads; `each` where
a price is for one spot; and `takes`, how its answer is written, as `checkEntry` says it. `match`
takes a field with its name, as `ask` gives it, since spots is known by name, and `{ today }`. A web
page imports `@foundationforest/categories/browser` and passes the files:
`loadCategories({ directory, labels, lists, categories })`. How an answer reads in English, for a
screen, and the line an app shows where a category has no `handshake` of its own, are
[`wording/`](../wording/)'s.

## Promises

1. **A live category only grows, and so does a shared list.** `check.sh` fails on any change to a
   category file or a shared list that, against main, would stop something already posted from
   fitting, change what a profile is, or take a value from a shared list.
2. **A label is for good.** `check.sh` fails when a label on main leaves `labels.json`.
3. **A suggestion never changes what fits or what matches.** `checkEntry` and `match` read no `ask`
   and no `handshake` line; the package's tests take every one out and get the same answers.
4. **No other signed text reads as a handshake.** Text shaped as an entry, an item or a request, or
   holding any field more, is refused.

## Limits

- `checkEntry` checks shape, not truth: a listing that fits may still lie, and a review that fits may
  be about a deal that never happened. A handshake narrows that, never closes it.
- An entry cannot show its subject's label.
- A handshake protects only when asked for before the deal. Its time is the giver's word.
- The giver can undo one: ending the key that signed it as of an earlier time leaves it signed by a
  key that had ended. And it can be checked only while the giver's profile entry can be read.
- Two profiles of one person in different roles cannot be told apart, so a person can shake hands
  with themselves across roles. A handshake costs nothing to make, so only an index that counts one
  review and one report from one writer about one subject caps it.
- A review or a report that carries a handshake makes it public: who dealt with whom, and when.
- A subject or a handshake that names a profile id can be tied to a folder only where that folder
  keeps a verification proof for it.
- Nothing yet holds the eight types' own rules, which live in the package's code, to only growing.

## Advice

Not rules: what works, and why.

- Each side asks the other for a handshake before paying or handing anything over: after a deal
  gone wrong, the other side will not give one.
- An index can check a handshake when the entry first arrives and keep its answer: a backdated end
  then shows in the profile entry, dated after the handshake it undoes.
- A circle written from memory is 1 km, centred on the neighbourhood the person names, whose name
  goes in the `description`. A whole country is a big circle.
- An app placing a circle from where the person stands keeps them inside it, never at its centre,
  which points to their door: it moves the centre by up to a tenth of the radius, the same way each
  time for that profile, so listings cannot be averaged back to the spot. A public spot, radius 0,
  moves nothing.
- "Mornings" is not a time: ask for the hours. Weekly hours are several answers: Monday to Friday 9
  to 17 and Saturday 10 to 14 are two. All seven weekdays is hours on any day. Clock times at both
  ends of a span, taken slots, exceptions and "every two weeks" go in words.
- An app takes a date's zone from the listing's place when it has one: the hours are where the
  deal is.
- A minimum, a pack or a call-out fee goes in the `description`.
- Where a listing has no title, show the start of its description. A contact is public, and the
  same contact on two profiles links them.
