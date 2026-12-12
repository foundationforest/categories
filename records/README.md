# records

A record is something a person keeps for themselves: a calendar, their contacts, their health
records. Like a market, each kind of record has a shape, the open description of what it holds.
Unlike a market, nothing in a record is listed, nobody is found through it, and no index counts
any of it: it is kept, not offered. Shapes are not only for markets, and this directory is for
the shapes of records. It holds none yet.

## What the standards already say

As [hosts](https://github.com/foundationforest/standards/blob/main/hosts/README.md) and
[keys](https://github.com/foundationforest/standards/blob/main/keys/README.md) write them:

- Any folder can keep locked entries, and a folder in no market needs no profile id.
- An access key with `read` is handed the folder keys, so it opens the folder's locked entries:
  a person can give one to an app or an AI.
- Ending that key stops it opening what is locked from then on. What was locked before, it can
  still open: ending a key locks nothing again.
- A locked entry still shows anyone that it exists, its path, its time and its size; never what it
  holds. So a kind's paths should say nothing.

## Planned

- Each kind of record its own shape and, for each person, its own folder, never combined with
  another kind, as one market is never combined with the next: a key with `read` then opens one
  kind, and only it.
- One file for each kind here, as [`markets/`](../markets/) holds one for each market.

Nothing here is built, and nothing has a date. To propose a kind, open an issue that says what a
person would keep in it, and whom they would hand it to.
