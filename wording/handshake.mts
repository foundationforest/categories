// When a handshake makes sense, in plain English, for an app to show where people deal: a category's own
// line, or else the one every profile shows. Words for a screen, not part of the format. Like read, it
// imports only the browser entry, from its source here, and moves out of this repo later.

import type { Category } from '../format/src/browser.ts'

/** What a handshake makes sense before, where a category says nothing of its own, and in People. */
export const HANDSHAKE_LINE = 'Shake hands before you pay or hand anything over.'
/** When a handshake makes sense in `category`: its own line, or else HANDSHAKE_LINE. */
export const handshakeOf = (category: Category | undefined): string => category?.handshake ?? HANDSHAKE_LINE
