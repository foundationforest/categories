// The browser entry as a page uses it: given the files as data, it reads none. categories.test.ts runs
// this with --disallow-code-generation-from-strings, which makes eval and new Function throw, as a
// content security policy without unsafe-eval does, and gives it on stdin { files, cases }: the files,
// and a JSON list of calls, each a method's name and its arguments. It answers with a JSON list of
// what each call returned, on stdout.

import { readFileSync } from 'node:fs'
import { loadCategories, type Files } from '../src/browser.ts'

let made = true
try {
  new Function('')
} catch {
  made = false
}
if (made) throw new Error('code was made from a string: run this with --disallow-code-generation-from-strings')
type Call = [method: 'checkEntry' | 'ask' | 'match' | 'read', ...args: unknown[]]
const { files, cases } = JSON.parse(readFileSync(0, 'utf8')) as { files: Files; cases: Call[] }
const browser = loadCategories(files)
process.stdout.write(JSON.stringify(cases.map(([method, ...args]) => (browser[method] as (...args: unknown[]) => unknown)(...args))))
