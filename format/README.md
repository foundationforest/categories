# Format

The standard for what entries hold in every Forest category, and in People. How an entry is signed
and stored is the standards': [hosts](https://github.com/foundationforest/standards/blob/main/hosts/README.md)
for folders, entries and files,
[conversations](https://github.com/foundationforest/standards/blob/main/conversations/README.md) for
signed text, and [verifiers](https://github.com/foundationforest/standards/blob/main/verifiers/README.md)
for the proof that backs a profile id. This page says what an entry's body holds.

## What it is

- A category holds the stored form: one way to write each thing.
- Anything that can be worked out from it is a view, and belongs to the program that shows it.
- A view must be an exact conversion. Where it is not, store what the person said.

The test for anything an entry holds: would two apps need to agree on it to read each other's
entries? If not, it stays out. A category file also holds its own words, how to ask, its summary,
its icon and which fields come first, since no app knows a category by name.

A **rule** is checked, by [`check.sh`](check.sh) on a category file or by `checkEntry` on an entry,
which refuses one that breaks it. A **suggestion** says how to ask or what to show: any program may
ignore it, it may change at any time, even in a live category, and no entry is checked against it.

## A category file

`categories/<name>.json` holds these keys and no others:

| Key | Holds |
|---|---|
| `name` | The file's name: lowercase letters, digits and single hyphens, at most 64; never `people`, People's label. |
| `summary` | What the dealing is: one line, at most 80 characters. |
| `description` | Optional: more, in one line. |
| `status` | `beta` or `live`. |
| `icon` | Optional: an icon in [`icons.json`](icons.json), no other category's. |
| `roles` | Each `{ "role", "listings" }`, each role once: a word spelled as a name is, and `offers` or `requests`. |
| `listing` | A listing's fields, by name. |
| `preview` | Optional: the listing fields that matter first, after `title` and `description`, which `ask` gives first. Left out: `price`, then the place fields, of those it has. |
| `handshake` | Optional, a suggestion: when a handshake makes sense here, one line of at most 120 characters, since an app shows it where people deal (The handshake). |

A field's name is a lowercase letter, then letters and digits, at most 64; never `title` or
`contact`, which every listing may hold. Where a category has them, `description` is one text,
`price` one price and `spots` one number with no unit, since programs read them by name. The
shortest field is `{ "type": "text" }`.

A field's **rules**:

- `type`: one of the eight.
- `several`: `true` for a list of answers, or the roles that answer with one, such as `["buyer"]`,
  among the field's own. A buyer may take several sizes, but a coat has one, and a seller who
  ticked them all would match every buyer. Never on a price: another price is another listing.
- `roles`: the roles whose listings hold it. Left out: all.
- `when`: it applies only when each choice field named holds one of the values listed, such as
  `{ "kind": ["socks"] }`, never for a role the named field is not for. A field with several answers
  counts when any does. Never in a loop, which no form could ask. A listing never holds a field
  that does not apply.
- `values` on a choice; `unit` on a measure; `hourly: true` on a price that may be per hour. Each
  only there.

Its **suggestions**, under `ask`, are checked only for being well formed: each key for the type it
opens, each role one the category has, each label for one of the field's values.

- `label`: two or three words, for a value or a filter. Left out: the name in words.
- `question`, and a `hint`. Left out, the question is the label.
- `start`: where the input opens: a place's `radiusKm`; a date's `way`, `day`, which an app may offer
  to repeat weekly, or `from-to`, and `hours: true`; a number's `range: true`; an hourly price's
  `per: "hour"`, or else a total.
- `as`: by role, its own `label`, `question`, `hint` and `start`, over the field's, a `start` key by
  key.
- `long: true`: text of several lines.
- `labels`: how a choice's values read in a sentence, lower case but for names, such as
  `{ "xl": "XL" }`.

## The types

A listing is a JSON object of answers, by field name, any of which may be left out. A field takes
one answer, or with `several` a list of one or more, each different. Answers in two fields never pair
up: Lisbon from 12 to 15 May and Porto from 16 to 19 May are two listings. Numbers, amounts and
coordinates are decimal text, such as `"2.5"`; only `radiusKm` is a JSON number, whole.

`match` compares two answers of one field. An answer left out matches anything, and several match
when any pair does. How fields combine is each index's choice: one that hides a listing with no
answer checks for that itself.

**text**: the person's own words, never matched.

**choice**: one value from the field's `values`: its own list, or a shared list in
[`lists.json`](../lists.json) by name, such as `languages` or `countries`. A shared list's name is
lowercase letters, digits and single hyphens; each value has its words, and each country is a
two-letter code, as ISO 3166-1 writes one. Two choices match when the same.

**number**: `"10"`, or a range, both ends included: `{ "from": "9", "to": "11" }`; an end left out
is no limit. A measure names its `unit`: `minutes`, `hours`, `days`, `years`, `centimetres` or
`square-metres`. Two numbers match when they overlap.

**price**: one answer for the whole deal, `{ "amount": "40", "currency": "USD" }`, its currency a code
such as `EUR`; or, where the field is `hourly`, per hour, with `"per": "hour"`. Nothing else is per:
an hour is as long for every seller, and a day or a lesson is not. In a listing by a role spots is
for, a price is for one spot. In a request, it is the most the writer would pay. Prices match when
the offer's costs no more than the request's, in the same currency and per; ones that cannot be
compared never block. A minimum, a pack or a call-out fee goes in the description.

**place**: a circle, `{ "lat": "40.4342", "lon": "-3.7031", "radiusKm": 1 }`, in degrees and
kilometres. Radius 0 is an exact spot, set on a map; any other means "in or around here". A circle
written from memory is 1 km, centred on the neighbourhood the person names, whose name goes in the
`description`. An app placing one from where the person stands keeps them inside it, never at its
centre, which points to their door: it moves the centre by up to a tenth of the radius, the same way
each time for that profile, so listings cannot be averaged back to the spot. A public spot, radius 0,
moves nothing. A place has no name, which has a language and can disagree with its coordinates. A
whole country is a big circle. Two places match when their circles touch.

**date**: one day, `{ "on": "2026-11-24" }`; weekdays every week, `{ "every": ["monday", "thursday"] }`,
from a day and to a day if wanted; or a span, `{ "from": "2027-06-01", "to": "2027-08-31" }`, both
ends held and included. Each may hold hours: a `start`, and an `end` if wanted, as `HH:MM`, on each
of its days, an end before the start running past midnight; and the `zone` they are in, by IANA
name such as `Europe/Madrid`, never by offset. "Mornings" is not a time, so a writer asks for the
hours.

```json
{ "on": "2026-12-05", "start": "10:00", "end": "13:00", "zone": "Europe/Lisbon" }
{ "every": ["saturday"], "from": "2027-05-01", "to": "2027-09-30", "start": "10:00", "zone": "Europe/Lisbon" }
```

Weekly hours are several answers: Monday to Friday 9 to 17 and Saturday 10 to 14 are two. Clock
times at both ends of a span, taken slots, exceptions and "every two weeks" stay in words.

Two dates match when their real moments overlap, each read in its zone: a start alone is that
moment, and an answer with no hours the whole day, in the other's zone. Two weekly answers compare
in the week of a given day, today by default, since summer time moves one zone against another. An
app takes a date's zone from the listing's place when it has one: the hours are where the deal is.

A listing's **spots** is how many places an offer has, or how many people a request is for: one
whole number, `"0"` when full. Spots match when the offer's are at least the request's. Capacity has
one home, whatever the category, so a booking, once there is one, counts down one field.

**photo**: one of the files the entry names, by the SHA-256 of its bytes in lowercase hex. An entry
names its files beside its body, each `{ "sha256", "type", "size" }`, as
[hosts says](https://github.com/foundationforest/standards/blob/main/hosts/README.md#files); that
`type` is the file's media type, such as `image/jpeg`, never a field's. **link**: a web address
starting `https://` or `http://`. Neither is matched.

## What entries hold

Each entry sits at `<kind>/<id>` in the folder of the profile that wrote it, so the profile it is
about cannot erase it. Its body is a JSON object:

| Kind | Fits in | Says | Its body may hold |
|---|---|---|---|
| listing | a category profile | an offer or a request, as the role's `listings` says | the category's fields, `title`, `contact` |
| review | a category profile | how a deal with its subject went | `subject`, `listing`, `score`, `text`, `handshake` |
| report | any profile | "This profile is fake or a scam." | `subject`, `text`, `handshake` |
| connection | People | "We know each other." | `subject` |
| handshake | any profile | a handshake its profile received | `handshake`, and only it |

`checkEntry` refuses a kind where it does not fit, and a field not in its row. A review, a report
and a connection must hold `subject`; anything else may be left out. A review is the same in every
category: a category adds nothing to it.

Every listing may hold `title` and `contact`, as text. A title says what the listing is in a few
words: one line of at most 60 characters, so a card, a message or a search result shows it whole.
Where a listing has none, a reader shows the start of its description instead. A contact is how to
reach the writer outside Forest: it is public, and the same contact on two profiles links them.

`subject` names the profile an entry is about, by one key: `{ "profileId": "<profile id>" }` for a
verified profile, or `{ "folder": "<folder id>" }` for one with no verification. Both are 32 bytes in
base58 and look alike, so the key says which; a profile id spells a number below BN254's `r`, as
[keys](https://github.com/foundationforest/standards/blob/main/keys/README.md#the-profile-id) writes
one. An index counts by the profile id, which only a verification proof backs; a folder, which
anyone can make, only stands in.

In a review, `listing` is the deal's listing, `{ "folder": "<folder id>", "path": "listing/<id>" }`:
the folder it is in, and its path there, `<id>` one segment as hosts spells one. Where the subject is
a folder, the listing is in it. `score` is a number from `"1"` to `"10"`, at most one decimal; `text`
is the writer's words.

An entry's files sit beside its body, never in it, so `checkEntry` takes the list of them as an
argument of its own, and `files` is a field name like any other.

## People and connections

People is each person's one profile in no category, labelled `people`, where they connect with
people they know: trust is about a person, not a role, so it lives here, while ratings stay in a
category and are about skill. One word with no slash, `people` is never a category's label.
[`directory.json`](../directory.json) holds its name and words, beside the categories.

People holds connections, reports and the handshakes it received, and nothing else. A connection
fits only there, and holds its subject alone: what one person calls the other stays out of it. The
subject of a connection is a People profile too, but an entry cannot show its subject's label, so
that is each index's check. So is whether a connection counts: only when both people hold one about
each other.

## The handshake

A review or a report is its writer's word, and anyone can write one about any profile. A handshake
is the subject's word: one signed line, given to the person it deals with, that says it is dealing
with them. A review or a report that carries one comes from someone the subject dealt with, not from
a stranger.

Each side asks the other for one before paying or handing anything over: after a deal gone wrong,
the other side will not give one. An app says so where people deal: `handshakeOf(category)` gives
the category's own `handshake` line, or else `HANDSHAKE_LINE`, "Shake hands before you pay or hand
anything over."

A handshake is signed text, as
[conversations](https://github.com/foundationforest/standards/blob/main/conversations/README.md)
frames it: three blocks, each its length in 4 bytes, big-endian, then its bytes: the text, canonical
as hosts writes an entry's, an empty block, and a signature of the first two by an access key of the
giver's. Its text holds these five fields and no other:

```json
{ "v": 1, "folder": "<the giver's folder id>", "key": "<the access key's id>", "time": 1764590400000, "handshake": { "folder": "<the receiver's folder id>" } }
```

`v` is 1. `folder` is a folder id, and `key` an access key's id, 32 lowercase hex characters.
`time` is whole milliseconds since 1970, the giver's. `handshake` says whom it is for, shaped as a
subject: `{ "profileId" }` for a verified receiver. Every kind of text the standards sign keeps a
field no other has, an entry `path`, an item `address`, a request `request`; a handshake's is
`handshake`, so text signed as one never reads as another.

A review or a report carries the handshake its subject gave its writer, as `handshake`: the bytes
exactly as signed, in base64url without padding. The receiver keeps each one it receives as a locked
entry at `handshake/<id>`, its body `{ "handshake": "<the same bytes>" }`. The main way to name it
is the SHA-256 of the bytes in lowercase hex, so one kept twice lands on one path. No form asks for
either: the app attaches them, so `ask` never lists one.

`checkEntry` checks all of it that needs no key: that the bytes read as signed text with those five
fields, so spelled, and a signature that is not empty; and, where the subject is a folder, that the
handshake's folder is the subject's. It checks a review's or a report's handshake last. Each index
checks the rest:

- the signature, by the key the handshake names, which the giver's profile entry lists with
  `write`, and, if that key ended, that the handshake is dated at or before its `end`;
- that the giver is the subject: where the subject is a profile id, that the giver's folder shows it,
  by a verification proof it keeps;
- that it names the entry's writer, by the writer's folder or by the profile id that folder shows.

A handshake stands behind one review and one report by the person it is for. Enforcing that, and
which entry counts when several carry the same one, is each index's. So is whether an entry with no
handshake counts: this repo says what a handshake is, never that one is required.

## Labels

Each profile has a label: `<category>/<role>`, or `people` for People.
[`labels.json`](../labels.json) lists every label there has ever been: `people`, then each
`<category>/<role>` in the order added, the new ones of a change by category name, A to Z, each
category's roles in file order. It is for adding up what was said of a person across all their
profiles, so it only grows, keeping a renamed or removed category's labels: one left out would leave
a reported profile out. `check.sh` writes it, and fails when a label on main is gone.

## Status

A category starts as beta, and may change in any way. Once live, it never goes back, and only grows
on its rules: what was posted in it keeps fitting, and every profile stays what it is. `check.sh`
fails on any change against main that breaks this: the category gone; a role gone, or its `listings`
changed; a field gone; its type, unit or `several` changed, for any role; a value or `hourly` gone;
its `roles` narrowed; or a `when` added or narrowed. A shared list only grows too. A live category
that must break becomes a new category, with a new name.

## From a program

`format/` is a private npm package, `@foundationforest/categories`. Link it from a categories
checkout (`"file:../categories/format"`) after `npm ci && npm run build` there. It has no
dependencies: `categories.ts` imports nothing, the browser entry imports only it, and the Node
entry adds Node's own `fs`, `path` and `url`. It makes no code from strings, so it runs where a
content security policy forbids eval.

```ts
import { HANDSHAKE, PEOPLE, handshakeOf, labelOf, loadCategories, valuesOf } from '@foundationforest/categories'

const categories = loadCategories() // the checkout it sits in, or loadCategories(dir)
categories.checkEntry('knitting/client', 'listing', body, files) // null, or why it does not fit
categories.checkEntry(PEOPLE, 'connection', { subject: { folder } })
categories.checkEntry('knitting/client', HANDSHAKE, { handshake }) // one received, kept
categories.ask('knitting/client') // a listing's fields to ask, in order; ask(label, 'review') a review's
categories.match(field, a, b) // a is the offer's
categories.labels // labels.json: every label there has ever been
handshakeOf(categories.category('knitting')) // when a handshake makes sense there
valuesOf(field, categories.lists) // a choice's values
labelOf(field, 'es', categories.lists) // "Spanish"
```

`checkEntry` takes a label, a kind, a body and, where the entry names any, its files, and answers
with the first thing that does not fit, in plain words. `match` takes a field with its name, as `ask`
gives it, since spots is known by name; without one, it throws. It takes `{ today }`. A web page
imports `@foundationforest/categories/browser` and passes the files:
`loadCategories({ directory, labels, lists, categories })`. How an answer reads in English, for a
screen, is [`wording/`](../wording/)'s, apart from the format: a program may word things its own way.

## Promises

1. **A live category only grows, and so does a shared list.** `check.sh` fails on any change against
   main that would stop something already posted from fitting, change what a profile is, or take a
   value from a shared list.
2. **A label is for good.** `check.sh` fails when a label on main leaves `labels.json`.
3. **A suggestion never changes what fits.** `checkEntry` and `match` read no `ask` and no
   `handshake` line; the package's tests take every one out and get the same answers.
4. **Only a handshake reads as a handshake.** Text shaped as an entry, an item or a request, or
   holding any field more, is refused.

## Limits

- `checkEntry` checks shape, not truth: a listing that fits may still lie, and a review that fits may
  be about a deal that never happened. A handshake narrows that, never closes it.
- An entry cannot show its subject's label (People and connections).
- A handshake protects only when asked for before the deal.
- Its time is the giver's word.
- The giver can undo one: ending the key that signed it as of an earlier time leaves it signed by a
  key that had ended. And it can be checked only while the giver's profile entry can be read. An
  index can check a handshake when the entry first arrives and keep its answer, and a backdated end
  shows in the profile entry, dated after the handshake it undoes.
- That a folder keeps handshakes, how many and when, is public, never who gave them: each is locked.
  A review or a report that carries one makes it public: who dealt with whom, and when.
- A subject or a handshake that names a profile id can be tied to a folder only where that folder
  keeps a verification proof for it.
- Nothing yet holds the eight types' own rules, which live in the package's code, to only growing.
