import { useState } from 'react'
import { decode, type Result } from '../core/check.ts'
import { splitCin } from '../core/parse.ts'
import { registrationNotes } from '../core/reference.ts'
import { CopyId, Icon, MarkedIdentifier, Profile, StatusBadge } from './Common.tsx'

export const exampleCin = 'L17110MH1973PLC019786'
const exampleLlpin = 'AAA-1234'

function Breakdown({ id, llp }: { id: string, llp: boolean }) {
  const parts = splitCin(id)
  const info = decode(id, llp ? 'LLPIN' : 'CIN')
  const segments = llp ? [
    [id.slice(0, 3), 'Letter series', 'LLP'],
    ['-', 'Separator', 'Hyphen'],
    [id.slice(4), 'Serial number', id.slice(4)],
  ] : [
    [parts.listing, 'Listing status', info.listing],
    [parts.industry, 'Industry code', parts.industry],
    [parts.state, 'State / UT', info.state],
    [parts.year, 'Incorporation year', parts.year],
    [parts.type, 'Company type', info.type],
    [parts.registration, 'Registration no.', parts.registration],
  ]
  return <>
    <div className="identifier">
      <code aria-label={id}>{segments.map(([value], i) =>
        <span key={i} className={'part p' + i}>{value}</span>)}</code>
      <CopyId key={id} id={id} />
    </div>
    <dl className="segments">
      {segments.map(([value, label, result], i) => <div key={label}>
        <dt><span className={'p' + i}>{value}</span>{label}</dt>
        <dd>{result}</dd>
      </div>)}
    </dl>
    {llp && <p className="note">An LLPIN identifies a limited liability partnership.
      It doesn’t encode a state or year. Listing status doesn’t apply.</p>}
    {!llp && registrationNotes[parts.state] && <p className="note">{registrationNotes[parts.state]}</p>}
  </>
}

export function Guide() {
  const [llp, setLlp] = useState(false)
  return <aside className="inspector guide" aria-label="Identifier examples">
    <div className="inspector-title">
      <h2>Example breakdown</h2>
      <div className="switch">
        <button aria-pressed={!llp} onClick={() => setLlp(false)}>CIN</button>
        <button aria-pressed={llp} onClick={() => setLlp(true)}>LLPIN</button>
      </div>
    </div>
    <Breakdown id={llp ? exampleLlpin : exampleCin} llp={llp} />
  </aside>
}

export type Jump = (row: Result, issueIndex?: number) => void

export function Inspector({ row, jump, problems }: {
  row: Result, jump: Jump, problems: Result[]
}) {
  const next = problems.find(r => r.line > row.line) ?? problems[0]
  return <aside className="inspector" aria-label="Selected identifier">
    <div className="inspector-title">
      <span className="sr-only" role="status">Line {row.line}, {row.issues[0]?.message ?? 'valid format'}</span>
      <h2>Line {row.line}{row.details && !next && ' · ' + row.details.entity}</h2>
      <StatusBadge status={row.status} />
      {next && next !== row && <button className="text-action next-issue" onClick={() => jump(next)}>
        Next issue <Icon name="right" /></button>}
    </div>
    {!row.details && <button className="problem-id" onClick={() => jump(row)}>
      <MarkedIdentifier row={row} />
      <span className="sr-only"> Select issue on line {row.line}</span>
    </button>}
    {row.issues.length > 0 && <div className="issues">
      {row.issues.map((issue, index) => <button key={index} className={issue.level}
        onClick={() => jump(row, index)}>
        <span>{issue.message}</span><Icon name="edit" />
      </button>)}
    </div>}
    {row.details && <Breakdown id={row.id} llp={row.kind === 'LLPIN'} />}
    {row.duplicateOf && <p className="note">Duplicate of line {row.duplicateOf}</p>}
    <Profile row={row} />
  </aside>
}
