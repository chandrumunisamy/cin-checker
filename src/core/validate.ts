import { splitCin, type Entry } from './parse.ts'
import { companyTypes, privateTypes, states } from './reference.ts'

export type Issue = {
  level: 'invalid' | 'review'
  message: string
  from: number
  to: number // exclusive, relative to the trimmed identifier
}

function invalid(message: string, from: number, to = from + 1): Issue {
  return { level: 'invalid', message, from, to }
}

function review(message: string, from: number, to: number): Issue {
  return { level: 'review', message, from, to }
}

function describe(char: string) {
  if (char === ' ') return 'a space'
  if (char === '\t') return 'a tab'
  if (/^[!-~]$/.test(char)) return '“' + char + '”'
  return 'Unicode U+' + char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')
}

function checkChars(issues: Issue[], id: string, start: number, end: number,
                    field: string, expected: 'digit' | 'letter') {
  const pattern = expected === 'digit' ? /[0-9]/ : /[A-Z]/
  for (let i = start; i < end; i++) {
    if (!pattern.test(id[i])) {
      const suggestion = expected === 'digit' && id[i] === 'O' ? ' Did you mean zero (0)?' : ''
      issues.push(invalid(field + ' needs a ' + expected + ' at character ' + (i + 1)
        + '. Found ' + describe(id[i]) + '.' + suggestion, i))
    }
  }
}

function validateLlpin(id: string) {
  const issues: Issue[] = []
  if (/^[A-Z]{3}[0-9]{4}$/.test(id)) {
    return [invalid('Insert a hyphen after the first three letters. Use '
      + id.slice(0, 3) + '-' + id.slice(3) + '.', 3, 3)]
  }
  if (id.length !== 8) {
    const dash = id.indexOf('-')
    if (dash !== -1 && dash !== 3) {
      return [invalid('An LLPIN needs three letters before the hyphen. Found ' + dash + '.', 0, dash)]
    }
    if (dash === 3) {
      const count = id.length - 4
      return [invalid('An LLPIN needs four digits after the hyphen. Found '
        + count + (count === 1 ? ' character.' : ' characters.'), Math.min(8, id.length), id.length)]
    }
    return [invalid('Expected a 21-character CIN or an LLPIN like AAA-1234. Found '
      + id.length + (id.length === 1 ? ' character.' : ' characters.'), 0, id.length)]
  }
  checkChars(issues, id, 0, 3, 'The LLPIN prefix', 'letter')
  if (id[3] !== '-') issues.push(invalid('Replace character 4 with a hyphen, as in AAA-1234.', 3))
  checkChars(issues, id, 4, 8, 'The LLPIN serial', 'digit')
  if (id.endsWith('0000')) issues.push(review('The serial number is all zeros. Verify it on FileSure.', 4, 8))
  return issues
}

// Some historical records have a four-digit industry field or an alphabetic
// fifth character. Require the remaining fields to align before flagging one.
function possibleLegacyIndustry(id: string, currentYear: number) {
  const match = /^[UL]\d{4}[A-Z]?([A-Z]{2})(\d{4})([A-Z]{3})\d{6}$/.exec(id)
  return match && states[match[1]] && Number(match[2]) >= 1850
    && Number(match[2]) <= currentYear && companyTypes[match[3]]
}

function validateCin(id: string, currentYear: number) {
  const issues: Issue[] = []
  const legacy = possibleLegacyIndustry(id, currentYear)
  if (legacy) {
    if (id.length === 20) {
      return [review('Only four industry digits before the state code. Check for a missing digit or an older record.', 1, 5)]
    }
    issues.push(review('Character 6 is a letter in the industry code. Check for a typo or an older record.', 5, 6))
  }
  if (id.length !== 21) {
    // When the first five fields line up, a short registration number can
    // be completed without overwriting the entire identifier.
    if (/^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d*$/.test(id)) {
      return [invalid('A CIN needs 21 characters. The registration number needs six digits. Found '
        + (id.length - 15) + '.', Math.min(21, id.length), id.length)]
    }
    const extra = id.length - 21
    const reason = extra > 0 ? 'Remove ' + extra + ' extra character' + (extra === 1 ? '' : 's')
      : 'Check for ' + -extra + ' missing character' + (extra === -1 ? '' : 's')
    return [invalid('A CIN needs 21 characters. Found ' + id.length + '. ' + reason + '.',
      id.length, id.length)]
  }
  const { listing, year, state, type, registration } = splitCin(id)
  if (listing !== 'L' && listing !== 'U') {
    issues.push(invalid('Start the CIN with L for listed or U for unlisted.', 0))
  }
  if (!legacy) checkChars(issues, id, 1, 6, 'The industry code', 'digit')
  checkChars(issues, id, 6, 8, 'The state code', 'letter')
  if (/^[A-Z]{2}$/.test(state) && !states[state]) {
    issues.push(review('Unrecognised state code “' + state + '”. Check characters 7–8 on FileSure.', 6, 8))
  }
  checkChars(issues, id, 8, 12, 'The incorporation year', 'digit')
  if (/^\d{4}$/.test(year) && (year === '0000' || Number(year) > currentYear)) {
    issues.push(invalid('Check the year ' + year + '. It cannot be zero or later than ' + currentYear + '.', 8, 12))
  } else if (/^\d{4}$/.test(year) && Number(year) < 1850) {
    issues.push(review('The year ' + year + ' predates 1850. Confirm it in the registration record.', 8, 12))
  }
  checkChars(issues, id, 12, 15, 'The company type', 'letter')
  if (/^[A-Z]{3}$/.test(type) && !companyTypes[type]) {
    issues.push(review('Unrecognised company type “' + type + '”. Check characters 13–15 on FileSure.', 12, 15))
  } else if (listing === 'L' && privateTypes.has(type)) {
    issues.push(review('L means listed, but ' + type + ' indicates a private company. Check both codes.', 12, 15))
  }
  checkChars(issues, id, 15, 21, 'The registration number', 'digit')
  if (registration === '000000') {
    issues.push(review('The registration number is all zeros. Verify it on FileSure.', 15, 21))
  }
  // Put corrections before warnings, preserving position order within each.
  return issues.sort((a, b) => Number(a.level === 'review') - Number(b.level === 'review'))
}

export function validate({ id, kind }: Entry, currentYear: number): Issue[] {
  if (/^[A-Z]{3}[^A-Z0-9-]\d{4}$/u.test(id)) {
    return [invalid('Replace character 4 with a hyphen, as in AAA-1234.', 3, id.length - 4)]
  }
  // A pasted symbol can shift every position. Address that before decoding.
  const unexpected = /[^A-Z0-9-]/u.exec(id)
  if (unexpected) {
    const { index, 0: char } = unexpected
    return [invalid('Check character ' + (index + 1) + '. Remove or replace ' + describe(char) + '.',
      index, index + char.length)]
  }
  if (kind === 'LLPIN') return validateLlpin(id)
  if (id.includes('-')) return [invalid('A CIN contains no hyphens. Check character ' + (id.indexOf('-') + 1) + '.', id.indexOf('-'))]
  return validateCin(id, currentYear)
}
