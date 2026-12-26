import { useMemo, useState, type RefObject } from 'react'
import { downloadCsv } from '../core/csv.ts'
import type { Result } from '../core/check.ts'
import { Icon } from './Common.tsx'

type Props = {
  text: string
  input: RefObject<HTMLTextAreaElement | null>
  edit: (text: string, line: number) => void
  clear: () => void
  undo?: () => void
  sample: () => void
  check: () => void
  checked: boolean
  active?: number
  rows: Result[]
  emptyError: boolean
  selectLine: (line: number) => void
}

const lineHeight = 28

export function centerLine(area: HTMLTextAreaElement, line: number) {
  const middle = Math.floor(area.clientHeight / lineHeight / 2)
  area.scrollTop = Math.max(0, (line - middle - 1) * lineHeight)
}

// Render just the numbers beside the visible lines, even for very large pastes.
export function Editor({ text, input, edit, clear, undo, sample, check, checked, active, rows, emptyError, selectLine }: Props) {
  const [scroll, setScroll] = useState(0)
  const first = Math.floor(scroll / lineHeight)
  const lines = useMemo(() => text.split('\n'), [text])
  const count = useMemo(() => checked ? rows.length : lines.filter(s => s.trim()).length, [checked, rows.length, lines])
  const single = checked && count === 1
  const flags = useMemo(() => new Map(rows.filter(r => r.issues.length).map(r => [r.line, r.status])), [rows])
  function syncCaret() {
    const area = input.current
    if (checked && area) selectLine(area.value.slice(0, area.selectionStart).split('\n').length)
  }
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'
  return <section className="editor" aria-label="Identifier input">
    <div className="editor-label">
      <label htmlFor="identifiers">Identifiers</label>
      <span>One per line</span>
      {text.trim() ? <button className="text-action" onClick={clear}>Clear all</button>
        : <button className="text-action" onClick={sample}><Icon name="sample" />Try sample list</button>}
    </div>
    <div className={'field' + (emptyError ? ' has-error' : '')}
      style={{ '--gutter': Math.max(42, 18 + String(lines.length).length * 9) + 'px',
        '--line': lineHeight + 'px' } as React.CSSProperties}>
      <div className="gutter" aria-hidden="true">
        <div style={{ transform: 'translateY(-' + scroll % lineHeight + 'px)' }}>
          {Array.from({ length: Math.min(lines.length - first, 14) }, (_, i) => {
            const line = first + i + 1
            return <span key={line} className={(active === line ? 'current ' : '') + (flags.get(line) ?? '')}>{line}</span>
          })}
        </div>
      </div>
      <textarea id="identifiers" ref={input} spellCheck={false} wrap="off" dir="ltr"
        autoComplete="off" autoCorrect="off" autoCapitalize="characters"
        placeholder="Paste a CIN or LLPIN here…"
        aria-invalid={emptyError} aria-describedby="input-note"
        onScroll={e => setScroll(e.currentTarget.scrollTop)}
        onClick={syncCaret}
        onKeyUp={e => { if (e.key.startsWith('Arrow')) syncCaret() }}
        onChange={e => {
          const { value, selectionStart } = e.currentTarget
          edit(value, value.slice(0, selectionStart).split('\n').length)
        }}
        onKeyDown={e => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            check()
          }
        }}
        value={text} />
      <div className="editor-toolbar">
        {undo ? <button className="text-action" onClick={undo}>Undo clear</button> :
          <span>{count.toLocaleString('en-IN')} {count === 1 ? 'entry' : 'entries'}</span>}
        {checked && <span className="updating">Live updates</span>}
        {single ? <button className="export" onClick={() => downloadCsv(rows)}>
          <Icon name="download" />Export CSV
        </button> : <button className="primary" onClick={check}>
          {checked ? 'View results' : 'Check identifiers'} <kbd>{shortcut} ↵</kbd>
        </button>}
      </div>
    </div>
    <div id="input-note" className={emptyError ? 'input-error' : 'input-note'}>
      {emptyError ? <span role="alert">Enter at least one CIN or LLPIN, or try the sample list.</span>
        : single ? 'Format only. Confirm registration on FileSure.'
        : <><Icon name="lock" />Your list stays in this browser.</>}
    </div>
  </section>
}
