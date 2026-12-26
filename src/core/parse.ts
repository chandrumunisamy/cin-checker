export type Entry = {
  line: number
  start: number // UTF-16 offset of the trimmed identifier in the textarea
  id: string
  original: string
  kind: 'CIN' | 'LLPIN'
}

export function normalize(value: string) {
  // Uppercase ASCII only. For example, ß must never silently become SS.
  const upper = value.replace(/[a-z]/g, c => c.toUpperCase())
  return upper.replace(/^([A-Z]{3})[\u2010-\u2015\u2212]([0-9]{4})$/, '$1-$2')
}

export function parseLines(input: string): Entry[] {
  const entries: Entry[] = []
  let offset = 0
  const lines = input.split(/\r\n?|\n/)
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    const original = raw.trim()
    const id = normalize(original)
    if (id) {
      const start = offset + raw.length - raw.trimStart().length
      // Route even a broken identifier to the most helpful set of rules.
      const kind = id.length <= 12 || /^[A-Z]{3}-/.test(id) ? 'LLPIN' : 'CIN'
      entries.push({ id, original, line: i + 1, start, kind })
    }
    offset += raw.length + (input.startsWith('\r\n', offset + raw.length) ? 2 : 1)
  }
  return entries
}

export function splitCin(id: string) {
  return {
    listing: id[0],
    industry: id.slice(1, 6),
    state: id.slice(6, 8),
    year: id.slice(8, 12),
    type: id.slice(12, 15),
    registration: id.slice(15),
  }
}

export function profileUrl(id: string) {
  return 'https://www.filesure.in/search?q=' + encodeURIComponent(id)
}
