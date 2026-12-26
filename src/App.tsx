import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { checkBatch, selection, type Result } from './core/check.ts'
import { Header, Help } from './components/Common.tsx'
import { centerLine, Editor } from './components/Editor.tsx'
import { Guide, Inspector, exampleCin } from './components/Inspector.tsx'
import { Results } from './components/Results.tsx'

const samples = [
  exampleCin, 'AAA-1234', 'U62013MH2O23PTC411571', 'U25209GJ1993NIL019235',
  'L99999MH1863PLC000002', 'AAA-12O4', 'U51201TZ2024PTC032416', exampleCin,
].join('\n')

function showResults() {
  const target = document.getElementById('results')
  target?.focus({ preventScroll: true })
  target?.scrollIntoView()
}

export function App() {
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const [emptyError, setEmptyError] = useState(false)
  const [cleared, setCleared] = useState('')
  const [line, setLine] = useState<number>()
  const input = useRef<HTMLTextAreaElement>(null)
  const justChecked = useRef(false)
  const rows = useMemo(() => checked ? checkBatch(text) : [], [checked, text])
  const problems = useMemo(() => rows.filter(r => r.issues.length), [rows])
  const selected = rows.find(r => r.line === line) ??
    problems.find(r => r.status === 'invalid') ?? problems[0] ?? rows[0]

  // Wait for the shorter editor and the result list to be laid out.
  useLayoutEffect(() => {
    if (!justChecked.current || !input.current || !selected) return
    justChecked.current = false
    centerLine(input.current, selected.line)
    if (window.innerWidth < 900 && rows.length > 1) showResults()
    else document.getElementById('workspace')?.scrollIntoView({ block: 'nearest' })
  }, [rows, selected])

  function edit(value: string, lineNumber?: number) {
    setText(value)
    setCleared('')
    setEmptyError(false)
    setLine(lineNumber)
    if (!value.trim()) setChecked(false)
  }

  function run(value: string) {
    if (!value.trim()) {
      setEmptyError(true)
      input.current?.focus()
      return
    }
    if (checked && rows.length > 1) return showResults()
    if (checked && selected) {
      if (selected.issues.length) jump(selected)
      return
    }
    justChecked.current = true
    setCleared('')
    setText(value)
    setChecked(true)
    setLine(undefined)
    setEmptyError(false)
  }

  function jump(row: Result, issueIndex = 0) {
    const area = input.current!
    setLine(row.line)
    const [start, end] = selection(row, row.issues[issueIndex])
    area.focus({ preventScroll: true })
    area.setSelectionRange(start, end)
    centerLine(area, row.line)
    // Mirror the fixed-width font to keep the selected characters in view
    // even when a source spreadsheet has padded its cells with spaces.
    const column = start - area.value.lastIndexOf('\n', start - 1) - 1
    area.scrollLeft = Math.max(0, column * parseFloat(getComputedStyle(area).fontSize) * 0.6 - area.clientWidth / 2)
    document.getElementById('workspace')?.scrollIntoView({ block: 'start' })
  }

  return <>
    <Header />
    <main className={'wrap' + (checked ? ' checked' : '')}>
      <div className="intro">
        <span className="eyebrow">Free tool · No sign-in needed</span>
        <h1>CIN &amp; LLPIN <span>checker</span></h1>
        <p>Check one identifier or paste a column from Excel to find format errors and duplicates.</p>
      </div>
      <div id="workspace">
        <Editor text={text} edit={edit} checked={checked} input={input}
          rows={rows} active={selected?.line} emptyError={emptyError} selectLine={setLine}
          undo={cleared ? () => run(cleared) : undefined}
          sample={() => run(samples)} check={() => run(text)}
          clear={() => { edit(''); setCleared(text); input.current?.focus() }} />
        {selected ? <Inspector row={selected} jump={jump} problems={problems} /> : <Guide />}
      </div>
      {rows.length > 1 && <Results rows={rows} jump={jump} active={selected?.line}
        back={() => { input.current?.focus({ preventScroll: true }); document.getElementById('workspace')?.scrollIntoView() }} />}
      <Help />
    </main>
  </>
}
