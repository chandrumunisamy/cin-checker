import { useState } from 'react'
import { type Result, statusText } from '../core/check.ts'
import { downloadCsv } from '../core/csv.ts'
import type { Jump } from './Inspector.tsx'
import { Icon, MarkedIdentifier, Profile, StatusBadge } from './Common.tsx'

const filters = {
  all: 'All', invalid: 'Invalid', review: 'Needs verification', valid: 'Valid', duplicates: 'Duplicates',
}
type Filter = keyof typeof filters
const pageSize = 25
const fmt = (value: number) => value.toLocaleString('en-IN')

function Row({ row, jump, selected }: { row: Result, jump: Jump, selected: boolean }) {
  const d = row.details
  const message = row.issues[0]?.message
  return <tr className={selected ? 'selected' : ''} onClick={e => {
    if (!(e.target as HTMLElement).closest('a,button')) jump(row)
  }}>
    <td className="number"><span>Line </span>{row.line}</td>
    <td className="result-id">
      <button onClick={() => jump(row)}
        aria-label={'Edit line ' + row.line + ', ' + statusText[row.status] + '. ' + (message ?? '')}>
        <MarkedIdentifier row={row} />
      </button>
      {row.duplicateOf && <small>Duplicate of line {row.duplicateOf}</small>}
    </td>
    <td className="result-status"><StatusBadge status={row.status} /></td>
    {message ? <td className={'reason ' + row.status} colSpan={5}>
      <span>{message} {row.issues.length > 1 && <strong>+{row.issues.length - 1} more</strong>}</span>
    </td> : d && <>
      <td className="data" data-label="Entity">{d.entity}</td>
      <td className="data" data-label="Listing">{d.listing}</td>
      <td className="data" data-label="State / UT">{d.state}</td>
      <td className="data" data-label="Year">{d.year}</td>
      <td className="data type" data-label="Type">{d.type}</td>
      {row.kind === 'LLPIN' && <td className="mobile-llp">LLP · Listing doesn’t apply. Look up state and year on FileSure.</td>}
    </>}
    <td className="row-actions">
      {message && <button className="edit" onClick={() => jump(row)} aria-label={'Fix line ' + row.line}>
        <Icon name="edit" /><span>Edit</span>
      </button>}
      <Profile row={row} compact />
    </td>
  </tr>
}

export function Results({ rows, jump, active, back }: {
  rows: Result[], jump: Jump, active?: number, back: () => void
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const [requested, setPage] = useState(0)
  const counts: Record<Filter, number> = { all: rows.length, valid: 0, review: 0, invalid: 0, duplicates: 0 }
  for (const row of rows) {
    counts[row.status]++
    if (row.duplicateOf) counts.duplicates++
  }
  const visible = filter === 'all' ? rows : rows.filter(r => filter === 'duplicates' ? r.duplicateOf : r.status === filter)
  const onlyIssues = !visible.some(r => r.status === 'valid')
  const pages = Math.ceil(visible.length / pageSize)
  const page = Math.min(requested, Math.max(0, pages - 1))
  const start = page * pageSize
  function go(to: number) {
    setPage(to)
    document.getElementById('results')?.scrollIntoView()
  }
  return <section id="results" tabIndex={-1} aria-label="Results">
    <div className="results-title">
      <h2>Results</h2>
      <button className="text-action back" onClick={back}>Edit list</button>
      <button className="export" onClick={() => downloadCsv(visible)} disabled={!visible.length}
        title={'Export ' + visible.length + ' matching rows'}>
        <Icon name="download" />Export CSV{filter !== 'all' && ' (' + fmt(visible.length) + ')'}
      </button>
    </div>
    <div className="filters" role="group" aria-label="Filter results">
      {(Object.keys(filters) as Filter[]).map(key => <button key={key}
        aria-pressed={filter === key} className={key} onClick={() => { setFilter(key); setPage(0) }}>
        {filters[key]} <span>{fmt(counts[key])}</span>
      </button>)}
    </div>
    <p className="sr-only" role="status">{fmt(counts.invalid)} invalid, {fmt(counts.review)} need verification.
      Showing {fmt(visible.length)} entries.</p>
    <p className="result-hint">Select a row to edit its line. Format checks don’t confirm registration.</p>
    {visible.length ? <table>
      <thead><tr>
        <th scope="col">Line</th><th scope="col">Identifier</th><th scope="col">Status</th>
        {onlyIssues ? <th colSpan={5} scope="colgroup">What to check</th> :
          ['Entity', 'Listing', 'State / UT', 'Year', 'Type'].map(h => <th key={h} scope="col">{h}</th>)}
        <th scope="col"><span className="sr-only">Actions</span></th>
      </tr></thead>
      <tbody>
        {visible.slice(start, start + pageSize).map(row => <Row key={row.line} row={row}
          jump={jump} selected={row.line === active} />)}
      </tbody>
    </table> : <div className="none">No {filter === 'review' ? 'entries need verification' :
      filter === 'duplicates' ? 'duplicates found' : filters[filter].toLowerCase() + ' entries'}.
      <button className="text-action" onClick={() => { setFilter('all'); setPage(0) }}>Show all</button>
    </div>}
    {pages > 1 && <div className="pagination">
      <span>{fmt(start + 1)}–{fmt(Math.min(start + pageSize, visible.length))} of {fmt(visible.length)}</span>
      <button disabled={!page} onClick={() => go(page - 1)}><Icon name="left" />Previous</button>
      <button disabled={page + 1 >= pages} onClick={() => go(page + 1)}>Next<Icon name="right" /></button>
    </div>}
  </section>
}
