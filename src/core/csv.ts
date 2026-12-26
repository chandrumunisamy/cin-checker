import { statusText, lookup, type Result } from './check.ts'

function cell(value: string | number | undefined) {
  const text = String(value ?? '')
  // Quoting alone does not prevent spreadsheets from evaluating formulas.
  const safe = /^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function csv(rows: Result[]) {
  const header = ['Line', 'Identifier', 'Status', 'Duplicate of line', 'Entity',
    'Listing', 'State or UT', 'Year', 'Type', 'Issues', 'FileSure']
  const records = rows.map(row => {
    const d = row.details
    const identifier = row.status === 'invalid' ? row.original : row.id
    return [row.line, identifier, statusText[row.status], row.duplicateOf, d?.entity,
      d?.listing, d?.state, d?.year, d?.type, row.issues.map(i => i.message).join(' | '),
      lookup(row) ?? ''].map(cell).join(',')
  })
  return '\uFEFF' + header.map(cell).join(',') + '\r\n' + records.join('\r\n') + '\r\n'
}

export function downloadCsv(rows: Result[]) {
  const url = URL.createObjectURL(new Blob([csv(rows)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'cin-check-' + rows.length + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
