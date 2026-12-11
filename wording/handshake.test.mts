// handshake.mts: a category's own line, or else the one every profile shows.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { Category } from '../format/src/browser.ts'
import { HANDSHAKE_LINE, handshakeOf } from './handshake.mts'

const knitting: Category = JSON.parse(readFileSync(new URL('../format/test/knitting.json', import.meta.url), 'utf8'))

test('when a handshake makes sense: a category may say, in one line, or else the one line every profile shows', () => {
  assert.equal(HANDSHAKE_LINE, 'Shake hands before you pay or hand anything over.')
  assert.equal(handshakeOf(knitting), 'Shake hands before you pay a deposit or send yarn.')
  const { handshake: _line, ...silent } = knitting
  assert.equal(handshakeOf(silent), HANDSHAKE_LINE)
  // People has no category, and shows the default.
  assert.equal(handshakeOf(undefined), HANDSHAKE_LINE)
})
