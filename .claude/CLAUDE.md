This repo is `categories`: the shared standard for content on Forest. The shape of every entry lives
here; the standard (`foundationforest/standard`) holds no content fields. Read `README.md` and
`format/README.md` before any task.

## Words

Use these words: category, role, label, People, listing, review, report, connection, connect
message, handshake, tap, vouch, field, type, rule, suggestion; and entry, file, index, directory
where needed.

- type: one of the eight questions any listing can answer (text, choice, number, price, place,
  date, photo, link). A field is one type with a name.
- rule and suggestion: a category file's two kinds of lines. A rule is checked against each entry; a
  suggestion, under `ask`, never is. A line a reader cannot see in an entry is never a rule.

- listing: an offer or a request; the profile's role says which, by its `listings` value
  (`offers`, `requests`). Always at `listing/<id>`.
- review, report, connection, vouch: each about one profile, which it names as its subject.
- People: each person's one profile in no category, labelled `people`, where they connect with
  people they know. It holds connections, vouches and reports, nothing else; a connection or a vouch
  fits only there, a report in any profile. Connections replace vouches.
- handshake: two taps a review or a report may carry, one each way between the writer and the
  subject; a tap is one signed message that says only it is a handshake.
- connect message: the one signed message each of two people sends the other to connect, with a
  name and a proof if wanted; once both have, each app writes its own connection. Never published.
- feedback: what people say about a profile, its reviews, vouches and reports. A word for docs and
  apps, never a kind.
- family: categories whose names start with the same word, such as `home-repair` and
  `home-cleaning`. A word for names and docs, never a kind, field or key.
- post: only the everyday verb, to post a listing, a review, a vouch or a report. No kind, field,
  path or heading uses it as a noun.

In prose the foundation is the Forest Foundation; its registered name, Open Forest Foundation, is
for legal text only. Plain words, no em-dashes.

## How to work in this repo

- One task per session. Open a pull request; never push to main.
- A pull request's title says what changed, in plain words, readable on its own: no session codes
  or item numbers. Each pull request lands as one commit under its title.
- A live category only grows, on its rules: `format/check.sh` fails on any change that would stop a
  listing or review already posted from fitting, or change what a profile is, and a live category
  that must break becomes a new category, with a new name. Its suggestions may change at any time. A
  shared list in `lists.json` only grows too. Nothing yet holds the eight types' own rules, which
  live in the package's code, to only growing, since `build/types.json` went: a check for that is
  needed before the first category goes live. A beta category may change in any way, and a pull
  request that breaks one still says so at its top, plainly: which entries stop fitting until they
  are posted again, and who must follow, in order: services first, then the app.
- A session never opens a pull request or acts in another repo, even to protect something live: it
  flags it and waits.
- Run `format/check.sh` before you push. It writes `directory.json` and `directory.md` from
  `categories/*.json`, and `labels.json`, every label there has ever been, which only grows: a label
  on main never leaves it. Commit all three. Never edit any of them by hand.
- Category files are data, and nothing in one is written only for AIs: the question a person reads
  in a form is what an AI reads. Each doc says what its reader needs, once: the README, in about 600
  words, says what a builder cannot guess, as reasons (why categories are narrow, why a name is
  costly to change, where to draw the line), what this repo takes now, as the Forest Foundation's
  call, and how to propose, and points to the format page; the format page, `format/README.md`, in
  about 1,500 words, is the standard: the only prose that says what a type, a category file and an
  entry hold and how a program uses the package. A cut moves each fact to the doc whose reader needs
  it, and drops only what another repo owns.
- The format page is for people and AIs who will build categories nobody here thought of: it gives
  the standard and the reasons, and leaves the judgment to them. It states as a rule only what the
  checks enforce (`format/check.sh` and `checkEntry`), each once with its reason; everything else is
  advice, with its reason, never a must. Its examples are its own, never a file in `categories/`, so
  it holds whatever `categories/` holds.
- The standard holds no content fields: what an entry holds, types included, is defined here, never
  in `foundationforest/standard`.
- Never say which network something runs on; network ids may appear as examples of a format. Never
  state anything as shipped.
