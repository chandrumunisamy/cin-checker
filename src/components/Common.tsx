import { useEffect, useRef, useState } from 'react'
import { lookup, statusText, type Result, type Status } from '../core/check.ts'

const paths = {
  external: 'M5 15 15 5M6 5h9v9',
  down: 'm5 8 5 5 5-5',
  left: 'm12 5-5 5 5 5',
  right: 'm8 5 5 5-5 5',
  lock: 'M5 9h10v8H5z M7 9V6a3 3 0 0 1 6 0v3 M10 12v2',
  download: 'M10 2v10m-4-4 4 4 4-4M3 13v4h14v-4',
  plus: 'M4 10h12M10 4v12',
  check: 'm4 10 4 4 8-8',
  edit: 'm13 4 3 3M3 17l4-1L17 6l-3-3L4 13z',
  sample: 'M6 3h8l3 3v11H6z M3 6v11 M9 8h5M9 11h5M9 14h3',
  copy: 'M7 7h10v10H7z M13 5V3H3v10h2',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={'badge ' + status}>{statusText[status]}</span>
}

export function Profile({ row, compact = false }: { row: Result, compact?: boolean }) {
  const url = lookup(row)
  if (!url) return null
  return <a className={compact ? 'compact-profile' : 'profile'} href={url}
    target="_blank" rel="noopener noreferrer" title={'Look up ' + row.id + ' on FileSure'}
    aria-label={compact ? 'Look up line ' + row.line + ' on FileSure (new tab)'
      : 'View on FileSure, line ' + row.line + ' (new tab)'}>
    {compact ? <span>FileSure</span> : 'View on FileSure'}<Icon name="external" />
  </a>
}

export function MarkedIdentifier({ row }: { row: Result }) {
  const id = row.status === 'invalid' ? row.original : row.id
  const issue = row.issues[0]
  if (id.length > 32) return <bdi>{id.slice(0, 27)}…</bdi>
  if (!issue || issue.to - issue.from >= id.length) return <bdi>{id}</bdi>
  return <bdi className={issue.level}>{id.slice(0, issue.from)}
    <mark>{id.slice(issue.from, issue.to)}</mark>{id.slice(issue.to)}</bdi>
}

export function CopyId({ id }: { id: string }) {
  const [label, setLabel] = useState('Copy identifier')
  useEffect(() => {
    if (label === 'Copy identifier') return
    const timer = setTimeout(() => setLabel('Copy identifier'), 1800)
    return () => clearTimeout(timer)
  }, [label])
  async function copy() {
    try {
      await navigator.clipboard.writeText(id)
      setLabel('Copied')
    } catch {
      setLabel('Select the text to copy')
    }
  }
  return <button className="copy" onClick={copy} title={label} aria-label={label}>
    <Icon name={label === 'Copied' ? 'check' : 'copy'} />
    <span aria-live="polite">{label === 'Copy identifier' ? '' : label}</span>
  </button>
}

export function Header() {
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    function close(e: Event) {
      if (menu.current && !menu.current.contains(e.target as Node)) menu.current.open = false
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
    }
  }, [])
  return <header className="site-header">
    <nav className="wrap" aria-label="Main">
      <a className="brand" href="https://www.filesure.in/" target="_blank" rel="noreferrer">
        <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M2 2h5v4h2V2h4v9H2zm13 0h7v5h-4v4h-3zM2 13h11v5H7v4H2zM15 13h4v5h-4z"/>
        </svg>FILESURE
      </a>
      <details className="tools" ref={menu} onKeyDown={e => {
        if (e.key === 'Escape') {
          e.currentTarget.open = false
          e.currentTarget.querySelector('summary')?.focus()
        }
      }}>
        <summary>Free tools <Icon name="down" /></summary>
        <div>
          <a href="https://www.filesure.in/tools/compliance-check" target="_blank" rel="noreferrer">Compliance Check <Icon name="external" /></a>
          <a href="https://www.filesure.in/xbrl-viewer" target="_blank" rel="noreferrer">XBRL Viewer <Icon name="external" /></a>
        </div>
      </details>
      <a className="help-link" href="#help">How it works</a>
      <a className="site-link" href="https://www.filesure.in/search" target="_blank" rel="noreferrer">
        <span>Company search</span><Icon name="external" />
      </a>
    </nav>
  </header>
}

export function Help() {
  return <>
    <section id="help" className="help">
      <h2>How it works</h2>
      <div>
        <details><summary>What does a valid format tell me?<Icon name="plus" /></summary>
          <p>The identifier follows the expected pattern. This check cannot confirm that a business
            exists, is active or still uses that number. Open its record on FileSure to check the details.</p>
        </details>
        <details><summary>Why might an entry need verification?<Icon name="plus" /></summary>
          <p>An unfamiliar code, unusual combination or older format deserves a closer look.
            We keep the details we can read. Companies can move or change type, so a state or
            company type can be newer than the incorporation year.</p>
        </details>
        <details><summary>Why are some LLP details missing?<Icon name="plus" /></summary>
          <p>An LLPIN is a serial number. State and incorporation year come from the LLP’s registration
            record. Company listing status does not apply to an LLP.</p>
        </details>
        <details><summary>How do I fix mistakes in a list?<Icon name="plus" /></summary>
          <p>Filter by Invalid, then select a row. The editor jumps to the original line and selects
            the problem where possible. Results update as you edit. Blank lines keep their line numbers.
            Duplicates point to the first matching line. CSV export includes all rows in the selected filter.</p>
        </details>
        <details><summary>Where does my data go?<Icon name="plus" /></summary>
          <p>Checks and exports run in this tab. The checker does not upload or save your list.
            Opening a FileSure lookup sends just that identifier to FileSure in a new tab.</p>
        </details>
      </div>
    </section>
    <footer>Independent internship project for FileSure
      <a href="https://github.com/chandrumunisamy/cin-checker" target="_blank" rel="noreferrer">
        Source &amp; validation rules <Icon name="external" /></a></footer>
  </>
}
