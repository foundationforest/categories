# Format

The standard for what entries hold in every Forest category, and in People.

## The rule

- A category holds the stored form: one way to write each thing.
- Anything that can be worked out from it is a view, and belongs to the program that shows it.
- A view must be an exact conversion. Where it is not, store what the person said.

The test for anything an entry holds: would two apps need to agree on it to read each other's
listings? If not, it stays out. A category file also holds its own words, how to ask, its summary,
its icon and which fields come first, since no app knows a category by name.

A **rule** is checked, by [`check.sh`](check.sh) on a category file or by `checkEntry` on an entry,
which refuses one that breaks it. A **suggestion**, under a field's `ask`, says how to ask: any
program may ignore it, and it may change at any time, even in a live category.

## The types

An entry is a JSON object of answers, by field name, any of which may be left out. A field takes one
answer, or with `several` a list of one or more, each different. Answers in two fields never pair
up: Lisbon from 12 to 15 May and Porto from 16 to 19 May are two listings. Numbers, amounts and
coordinates are decimal text, such as `"2.5"`; only `radiusKm` is a JSON number, whole.

`match` compares two answers of one field. An answer left out matches anything, and several match
when any pair does. How fields combine is each index's choice: one that hides a listing with no
answer checks for that itself.

**text**: the person's own words, never matched.

**choice**: one value from the field's `values`: its own list, or a shared list in
[`lists.json`](../lists.json) by name, such as `languages` or `countries`, which only grows. Two
choices match when the same.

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
in the week of a given day, today by default, since summer time moves one zone against another. An app takes a date's zone from the listing's place when it has one: the hours are
where the deal is.

A listing's **spots** is how many places an offer has, or how many people a request is for: one
whole number, `"0"` when full. Spots match when the offer's are at least the request's. Capacity has
one home, whatever the category, so a booking, once there is one, counts down one field.

**photo**: one of the entry's files, by the SHA-256 of its bytes in lowercase hex, listed in `files`
as [the standard names a file](https://github.com/foundationforest/standard/blob/main/folders/README.md#files).
**link**: a web address starting `https://` or `http://`. Neither is matched.

## The category file

`categories/<name>.json` holds these keys and no others:

| Key | Holds |
|---|---|
| `name` | The file's name: lowercase letters, digits and single hyphens, at most 64; never `people`, People's label. |
| `summary` | What the dealing is: one line, at most 80 characters. |
| `description` | Optional: more, in one line. |
| `status` | `beta` or `live`. |
| `icon` | Optional: an icon in [`icons.json`](icons.json), no other category's. |
| `number` | A whole number from 1, no other category's. |
| `roles` | Each `{ "role", "listings" }`: a word spelled as a name is, and `offers` or `requests`. |
| `listing` | A listing's fields, by name. `description` is one text, `price` one price, `spots` one number with no unit. |
| `preview` | Optional: the listing fields that matter first, after `title` and `description`, which `ask` gives first. |
| `review` | Optional: the fields a review here adds. |

A field's name is a lowercase letter, then letters and digits, at most 64, never `files`, `title`,
`contact`, or in a review `subject`, `listing`, `score`, `text` or `handshake`. The shortest field is
`{ "type": "text" }`.

A field's **rules**:

- `type`: one of the eight.
- `several`: `true` for a list of answers, or the roles that answer with one, such as `["buyer"]`. A
  buyer may take several sizes, but a coat has one, and a seller who ticked them all would match
  every buyer. Never on a price: another price is another listing.
- `roles`: the roles it is for, the writer's in a listing, the reviewed's in a review. Left out: all.
- `when`: it applies only when each choice field named holds one of the values listed, such as
  `{ "kind": ["socks"] }`. A field with several answers counts when any does. Never in a loop. An
  entry never holds a field that does not apply.
- `values` on a choice; `unit` on a measure; `hourly: true` on a price that may be per hour.

Its **suggestions**, under `ask`, are checked only for being well formed:

- `label`: two or three words, for a value or a filter. Left out: the name in words.
- `question`, and a `hint`. Left out, the question is the label.
- `start`: where the input opens: a place's `radiusKm`; a date's `way`, `day`, which an app may offer
  to repeat weekly, or `from-to`, and `hours: true`; a number's `range: true`; an hourly price's
  `per: "hour"`, or else a total.
- `as`: by role, its own `label`, `question`, `hint` and `start`, over the field's, a `start` key by
  key. In a review, the role is the one reviewed.
- `long: true`: text of several lines.
- `labels`: how a choice's values read in a sentence, lower case but for names, such as
  `{ "xl": "XL" }`.

## Profiles and labels

Each profile has a label: `<category>/<role>`, or `people` for People, a person's one profile in no
category, where they connect with people they know: trust is about a person, not a role, so it lives
here. One word with no slash, `people` is never a category's label.
[`directory.json`](../directory.json) holds its name and words, beside the categories.

[`labels.json`](../labels.json) lists every label there has ever been: `people`, then each
`<category>/<role>`, in the order added. It is for adding up what was said of a person across all
their profiles, so it only grows, keeping a renamed or removed category's labels: one left out would
leave a reported profile out. `check.sh` writes it, main's labels and then each new here, and fails when
one on main is gone.

## Reviews, reports, connections and vouches

| Kind | At | In | Says | Fields |
|---|---|---|---|---|
| review | `review/<id>` | a category profile | how a deal with the profile went | `subject`, `listing`, `score`, `text`, and the category's `review` fields |
| report | `report/<id>` | any profile | "This profile is fake or a scam." | `subject`, `text` |
| connection | `connection/<id>` | People | "We know each other." | `subject` |
| vouch | `vouch/<id>` | People | "I know this profile is real and honest." | `subject`, `text` |

Connections replace vouches, and our index counts no report in People: both leave with our AI
connector's next change.

`checkEntry` refuses each elsewhere, and a listing in People. The subject of a connection or a vouch
is a People profile too, but an entry cannot show its subject's label, so that is each index's check.
So is whether a connection counts: only when both people hold one about each other.

Each must hold `subject`, the address of the profile it is about. `listing` is the deal's listing,
`<profile address>/listing/<id>`. `score` is a number from `"1"` to `"10"`, at most one decimal.

Every listing may hold `title` and `contact`, as text. A title says what the listing is in a few
words: one line of at most 60 characters, so a card, a message or a search result shows it whole.
Where a listing has none, a reader shows the start of its description instead. A contact is how to
reach the writer outside Forest: it is public, and the same contact on two profiles links them. No
category lists these.

## Handshakes

A review or a report may carry `handshake`, so a reader can tell its subject took part in the deal:
two taps, one each way between the writer and the subject, dated within one day of each other. A tap
is one message as
[the standard signs one](https://github.com/foundationforest/standard/blob/main/folders/README.md#the-inbox),
signed by its sender's own main key, so it names no access key; its body is only
`{ "handshake": true }`, the package's `TAP_BODY`; and the entry keeps it exactly as signed. Either
side taps first, at any time, before or after the deal. The writer's tap, whose mirror is the
subject's:

```json
{ "from": "<writer>", "to": "<subject>", "time": 1764590400000, "body": { "handshake": true }, "sig": "<base64url>" }
```

The package imports nothing, so `checkEntry` checks all of that but the signatures and who wrote the
entry; a tap may also hold `host`, as any message may. Whether the signatures hold, whether the
writer is the other side, and whether an entry with no handshake counts are each index's: this repo
says what a handshake is, never that one is required. `ask` never lists it: the app attaches it.

A deal is private until one side writes a review or a report; then its handshake is public: who
dealt with whom, and when each tapped. Each tap's date is its sender's own word.

## Connect messages

Two people connect as two profiles shake hands: each sends the other one connect message, and once
both have, each app writes its own `connection`. Until then nothing is public, and a connection
still counts by the two entries alone. Removing one is each side's own, at any time.

A connect message is one message as the standard signs one, from one People profile to another, by
its sender's own main key, as a tap is. Its body is the package's `CONNECT_BODY`,
`{ "connect": true }`, and if wanted:

- `name`: what the sender asks to be called, one line of at most 60 characters. A typed name is only
  the sender's word.
- `proof`: a [facts proof](https://github.com/foundationforest/standard/blob/main/proofs/README.md#the-facts-proof)
  in the standard's JSON, from the sender's People profile (`label` `people`, `profile` the sender)
  for the receiver (`to` its address), showing their name from a stamp. Only a stamp that holds a
  name can show one: with our verifier, the ID check's. A proof names its reader, and that reader
  can show it to others.

```json
{ "from": "<sender>", "to": "<receiver>", "time": 1764590400000, "body": { "connect": true, "name": "Ana" }, "sig": "<base64url>" }
```

Either side sends first, and either may send again later: someone who gets an ID check after
connecting sends their proof then. Unlike a tap, a connect message is never published: it stays
between the two, and what each calls the other stays locked in their own folder, since a connection
holds its subject alone.

`checkConnect` checks the message's keys as `checkEntry` checks a tap's, that it goes from one
profile to another, its body, its name, and a proof's `label`, `profile` and `to`: one from another
profile would tie that profile to the sender's People, and one made for another reader fails the
receiver's check. It checks no signature, and cannot tell a People profile by its address. The proof
itself, read and checked with the standard's `factsProofFromJson` and `checkFacts`, is each app's:
its verifier, that it was made for the reader, how old it may be, and which of its facts is a name,
by what the verifier says of its facts.

## Status

A category starts as beta, and may change in any way. Once live, it never goes back, and only grows:
what was posted in it keeps fitting, and every profile stays what it is. `check.sh` fails on any
change to a category file against main that breaks this; nothing yet holds the eight types' own
rules, which live in the package's code, to only growing. A live category that must break becomes a
new category, with a new name.

## From a program

`format/` is a private npm package, `@foundationforest/categories`. Link it from a categories
checkout (`"file:../categories/format"`) after `npm ci && npm run build` there. It imports nothing
and makes no code from strings.

```ts
import { CONNECT_BODY, PEOPLE, checkConnect, labelOf, loadCategories, valuesOf } from '@foundationforest/categories'

const categories = loadCategories() // the checkout it sits in, or loadCategories(dir)
categories.checkEntry('knitting', 'client', 'listing', body) // null, or why it does not fit
categories.checkEntry(PEOPLE, 'connection', body) // People, which has no role
categories.labels // labels.json: every label there has ever been
categories.match(field, a, b) // a is the offer's
categories.read(field, value) // "Sat, Dec 5 at 10:00"
categories.read(field, value, { full: true }) // "Saturday, December 5 · 10:00 to 13:00"
categories.ask('knitting', 'client') // the fields to ask, in order; ask(PEOPLE, 'connection') too
valuesOf(field, categories.lists) // a choice's values
labelOf(field, 'es', categories.lists) // "Spanish"
checkConnect({ from, to, time, body: { ...CONNECT_BODY, name: 'Ana' }, sig }) // null, or why it is no connect message
```

`match` takes a field with its name, as `ask` gives it, since spots is known by name; without one,
it throws. `read` is a helper in English, not part of the standard: a program may word things its
own way. It gives a line, or with `full` the whole listing, and reads a price from `ask` as "each"
where it is for one spot; skipping dates that have passed is the reader's. For a review,
`checkEntry` and `ask` take the role reviewed last. `match` and `read` take `{ today }`. A web page
imports `@foundationforest/categories/browser` and passes the files:
`loadCategories({ directory, labels, lists, categories })`.
