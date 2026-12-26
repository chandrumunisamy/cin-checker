import { parseLines, profileUrl, splitCin } from './parse.ts'
import { companyTypes, states } from './reference.ts'
import { validate, type Issue } from './validate.ts'

export const statusText = {
  valid: 'Valid format', review: 'Needs verification', invalid: 'Invalid format',
}
export type Status = keyof typeof statusText

export function decode(id: string, kind: 'CIN' | 'LLPIN') {
  if (kind === 'LLPIN') {
    return { entity: 'LLP', listing: 'Not applicable', state: 'Lookup required',
      year: 'Lookup required', type: 'LLP' }
  }
  const parts = splitCin(id)
  return {
    entity: 'Company',
    listing: parts.listing === 'L' ? 'Listed' : 'Unlisted',
    state: states[parts.state] ?? 'Unknown (' + parts.state + ')',
    year: parts.year,
    type: companyTypes[parts.type] ?? 'Unknown (' + parts.type + ')',
  }
}

export function checkBatch(input: string, currentYear = new Date().getFullYear()) {
  const firstSeen = new Map<string, number>()
  return parseLines(input).map(entry => {
    const { id, kind, line } = entry
    const duplicateOf = firstSeen.get(id)
    if (!duplicateOf) firstSeen.set(id, line)
    const issues = validate(entry, currentYear)
    const status: Status = issues.some(i => i.level === 'invalid') ? 'invalid'
      : issues.length ? 'review' : 'valid'

    // Misaligned segments cannot be decoded safely.
    const canDecode = status !== 'invalid' && (kind === 'LLPIN' || id.length === 21)
    const details = canDecode ? decode(id, kind) : null
    return { ...entry, status, issues, duplicateOf, details }
  })
}

export type Result = ReturnType<typeof checkBatch>[number]

export function selection(row: Result, issue?: Issue) {
  return [row.start + (issue?.from ?? 0), row.start + (issue?.to ?? row.id.length)] as const
}

export function lookup(row: Result) {
  return row.status === 'invalid' ? null : profileUrl(row.id)
}
