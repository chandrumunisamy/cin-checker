import test from 'node:test'
import assert from 'node:assert/strict'
import { checkBatch, selection, lookup } from '../src/core/check.ts'
import { parseLines } from '../src/core/parse.ts'
import { csv } from '../src/core/csv.ts'
import { states, companyTypes } from '../src/core/reference.ts'

const fileSure = 'U62013MH2023PTC411571'
const check = (value: string) => checkBatch(value, 2026)[0]

test('decodes the two example companies and keeps listing independent of class', () => {
  assert.deepEqual(check('L17110MH1973PLC019786').details, {
    entity: 'Company', state: 'Maharashtra', year: '1973', listing: 'Listed', type: 'Public limited',
  })
  assert.equal(check(fileSure).details?.type, 'Private limited')
  assert.equal(check('U51109UP1974PLC003879').details?.listing, 'Unlisted')
  assert.equal(check('U51109UP1974PLC003879').status, 'valid')
})

test('recognises jurisdiction variants without checking formation dates', () => {
  const examples = {
    L26942TG1981PLC002887: 'Telangana', U62090TS2025PTC208949: 'Telangana',
    U45203CT1999PTC013266: 'Chhattisgarh', U29300CH1992OPC012505: 'Chandigarh',
    U51201TZ2024PTC032416: 'Tamil Nadu', U46692PN2023PTC224497: 'Maharashtra',
    U68100OD2025OPC049811: 'Odisha', U13100OR1956SGC000313: 'Odisha',
    U40109UR2001SGC025867: 'Uttarakhand', U47590UT2025PTC018780: 'Uttarakhand',
    U74999LH2021GOI011282: 'Ladakh', L00000CH1983PLC031318: 'Chandigarh',
    L99999MH1863PLC000002: 'Maharashtra', U74999RJ1857PLC000649: 'Rajasthan',
  }
  for (const [id, state] of Object.entries(examples)) {
    assert.equal(check(id).status, 'valid', id)
    assert.equal(check(id).details?.state, state)
  }
})

test('every reference code can be decoded', () => {
  for (const code of Object.keys(states)) assert.equal(check(fileSure.replace('MH', code)).status, 'valid')
  for (const code of Object.keys(companyTypes)) assert.equal(check(fileSure.replace('PTC', code)).status, 'valid')
})

test('unknown codes preserve known details and never imply verification', () => {
  const row = check('U62013ZZ2023XYZ411571')
  assert.equal(row.status, 'review')
  assert.equal(row.details?.year, '2023')
  assert.equal(row.issues.length, 2)
  assert.deepEqual(row.issues.map(i => row.id.slice(i.from, i.to)), ['ZZ', 'XYZ'])
  assert.equal(lookup(row), 'https://www.filesure.in/search?q=' + row.id)
})

test('historical anomalies and suspicious combinations go to review', () => {
  for (const id of ['U25209GJ1993NIL019235', 'U55101AP2002PTL039499', 'U72400AP2000UTC035934',
    'U72900PN2014SFC151895', 'L01403HR2006PTC036346', 'U99999MH1976PLC000000',
    'U4210PPN1982PTC028004', 'U0155AKA1996PTC020016', 'U5993DL1985PTC022472',
    'U4222QKA1972PTC100001', 'U62013MH1849PTC411571', 'L62013MH2023OPC411571']) {
    assert.equal(check(id).status, 'review', id)
  }
  assert.equal(check('U5993DL1985PTC022472').details, null)
})

test('year rules use the supplied year and ignore partial parses', () => {
  const id = fileSure.replace('2023', '2027')
  assert.equal(check(id).status, 'invalid')
  assert.equal(checkBatch(id, 2027)[0].status, 'valid')
  for (const year of ['0000', '2O23', '9E99', '9999']) {
    assert.equal(check(fileSure.replace('2023', year)).status, 'invalid')
  }
})

test('LLPINs have no prefix ceiling or inferred state, year or listing', () => {
  for (const id of ['AAA-0001', 'AAA-1234', 'ABC-9999', 'ZZZ-9999', 'aaa\u20111234', ' xyz–0100 ']) {
    assert.equal(check(id).status, 'valid')
    assert.deepEqual(check(id).details, { entity: 'LLP', type: 'LLP', listing: 'Not applicable',
      state: 'Lookup required', year: 'Lookup required' })
  }
  assert.equal(check('AAA-0000').status, 'review')
  assert.equal(lookup(check('aaa–1234')), 'https://www.filesure.in/search?q=AAA-1234')
})

test('missing LLPIN hyphen selects the insertion point', () => {
  const row = check('  AAA1234')
  assert.deepEqual(selection(row, row.issues[0]), [5, 5])
  assert.match(row.issues[0].message, /AAA-1234/)
})

test('pinpoints a wrong LLP separator and incomplete or oversized registration numbers', () => {
  for (const separator of [' ', '_', '/', '😅']) {
    const value = 'AAA' + separator + '1234'
    const row = check(value)
    assert.match(row.issues[0].message, /hyphen/)
    assert.equal(value.slice(...selection(row, row.issues[0])), separator)
  }
  const short = check(fileSure.slice(0, -1))
  assert.match(short.issues[0].message, /six digits. Found 5/)
  assert.deepEqual(selection(short, short.issues[0]), [20, 20])
  const long = check(fileSure + '23')
  assert.deepEqual(selection(long, long.issues[0]), [21, 23])
})

test('bad rows are explained and no lookup is offered for them', () => {
  for (const id of ['AA-1234', 'AAA-123', 'A1A-2004', 'AAA_1234', 'AAA-12O4', 'AAA-12345',
    'X17110MH1973PLC019786', 'U62013MH2023PTC41157', 'U62013MH2023PTC4115719',
    'U62013M12023PTC411571', 'U62013MH2023P1C411571', 'U62013MH2023PTC4115X1',
    'U62013 MH2023PTC411571', 'U62O13MH2023PTC411571', 'nonsense', '1'.repeat(21)]) {
    const row = check(id)
    assert.equal(row.status, 'invalid', id)
    assert.ok(row.issues[0].message.length)
    assert.equal(lookup(row), null)
  }
})

test('reveals all independent segment errors with invalid ahead of review', () => {
  const row = check('U62013ZZ20O3X1Z4O1571')
  assert.equal(row.status, 'invalid')
  assert.deepEqual(row.issues.map(i => i.from), [10, 13, 16, 6])
  assert.match(row.issues[0].message, /character 11/)
})

test('never silently coerces confusables, invisible characters or pasted emoji', () => {
  for (const c of ['😅', 'а', 'ß', '\u200b', '\u202e', '０', 'Ⅳ', '\t']) {
    const text = '  \n   AA' + c + '-1234'
    const row = check(text)
    assert.equal(row.status, 'invalid')
    assert.equal(text.slice(...selection(row, row.issues[0])), c)
  }
  assert.equal(check('ßA-1234').status, 'invalid')
})

test('preserves physical lines, leading whitespace offsets and duplicate references', () => {
  const input = '\r\n aaa–1234  \r\n\t\nAAA-1234\n   AAA-12o4 \r aaa-12o4'
  const rows = checkBatch(input)
  assert.deepEqual(rows.map(r => r.line), [2, 4, 5, 6])
  assert.deepEqual(rows.map(r => r.duplicateOf), [undefined, 2, undefined, 5])
  assert.equal(input.slice(...selection(rows[2], rows[2].issues[0])), 'o')
  assert.equal(input.slice(...selection(rows[3])), 'aaa-12o4')
  assert.equal(parseLines(' \t\n\r\n ').length, 0)
})

test('CSV preserves all rows, quotes fields and neutralises spreadsheet formulas', () => {
  const data = csv(checkBatch('AAA-1234\n aaa-1234\n=HYPERLINK("x","y")\n\u200b@sum(1)'))
  assert.equal(data.split('\r\n').length, 6)
  assert.ok(data.includes('"2","AAA-1234","Valid format","1"'))
  assert.ok(data.includes("'=HYPERLINK(\"\"x\"\",\"\"y\"\")"))
  assert.ok(data.includes("'\u200b@sum"))
})

test('large batch and extremely long lines are retained without a row cap', () => {
  const rows = checkBatch((fileSure + '\n').repeat(49999) + 'AAA-12O4')
  assert.equal(rows.length, 50000)
  assert.equal(rows[49998].duplicateOf, 1)
  assert.equal(rows[49999].status, 'invalid')
  assert.equal(check('😅'.repeat(100000)).status, 'invalid')
})
