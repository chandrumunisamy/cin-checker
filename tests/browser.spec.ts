import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const cin = 'U62013MH2023PTC411571'
const typo = 'U62013MH2O23PTC411571'
const input = (page: Page) => page.getByRole('textbox', { name: 'Identifiers' })
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })
const selected = (page: Page) => input(page).evaluate((area: HTMLTextAreaElement) =>
  area.value.slice(area.selectionStart, area.selectionEnd))

async function run(page: Page, value: string) {
  await input(page).fill(value)
  await button(page, 'Check identifiers').click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(input(page)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})

test('empty input, example switch, single company and reset', async ({ page }) => {
  await run(page, '   \n')
  await expect(page.getByRole('alert')).toContainText('at least one')
  await button(page, 'LLPIN').click()
  await expect(page.getByText(/An LLPIN identifies/)).toBeVisible()
  await run(page, cin)
  await expect(page.locator('aside')).toContainText('Maharashtra')
  await expect(page.locator('aside')).toContainText('Private limited')
  await expect(page.locator('aside a')).toHaveAccessibleName(/^View on FileSure, line 1/)
  await expect(page.locator('aside a')).toHaveAttribute('href', 'https://www.filesure.in/search?q=' + cin)
  await button(page, 'Clear all').click()
  await expect(input(page)).toHaveValue('')
  await expect(button(page, 'Try sample list')).toBeVisible()
  await button(page, 'Undo clear').click()
  await expect(input(page)).toHaveValue(cin)
})

test('sample, filters, precise correction, duplicate and LLP lookup', async ({ page }) => {
  await button(page, 'Try sample list').click()
  await button(page, 'Invalid 2').click()
  await expect(page.locator('tbody tr')).toHaveCount(2)
  await expect(button(page, 'Edit line 3,')).toHaveAccessibleName(new RegExp(typo))
  await button(page, 'Edit line 3,').click()
  expect(await selected(page)).toBe('O')
  await page.keyboard.type('0')
  await expect(page.locator('aside')).toContainText('Valid format')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await button(page, 'Duplicates 1').click()
  await expect(page.locator('tbody')).toContainText('Duplicate of line 1')
  await button(page, 'All 8').click()
  await expect(page.getByRole('link', { name: /Look up line 2/ })).toHaveAttribute('href',
    'https://www.filesure.in/search?q=AAA-1234')
})

test('single LLP states the lookup limits and makes no request when checking', async ({ page }) => {
  const requests: string[] = []
  page.on('request', request => requests.push(request.url()))
  await run(page, ' zzz–9999 ')
  const details = page.locator('aside')
  await expect(details).toContainText('Valid format')
  await expect(details).toContainText('doesn’t encode a state or year')
  await expect(details.getByRole('link')).toHaveAttribute('href', 'https://www.filesure.in/search?q=ZZZ-9999')
  await button(page, 'Clear all').click()
  await run(page, 'L26942TG1981PLC002887')
  await expect(details).toContainText('Telangana')
  await expect(details).toContainText('1981')
  expect(requests).toEqual([])
})

test('200 rows, 15 invalid, jump to line 199, edit and export just remaining errors', async ({ page }) => {
  const list = Array.from({ length: 200 }, (_, i) => (i >= 184 && i < 199) ? '  ' + typo : cin)
  await run(page, list.join('\n'))
  await button(page, 'Invalid 15').click()
  await expect(page.locator('tbody tr')).toHaveCount(15)
  await page.locator('tbody tr').last().getByText(/digit at character/).click()
  await expect(input(page)).toBeFocused()
  expect(await selected(page)).toBe('O')
  await expect(page.locator('.gutter .current')).toHaveText('199')
  await expect(page.locator('.gutter .current')).toBeInViewport()
  await page.keyboard.type('0')
  await expect(button(page, 'Invalid 14')).toBeVisible()
  const download = page.waitForEvent('download')
  await button(page, 'Export CSV').click()
  const data = await readFile(await (await download).path(), 'utf8')
  const lines = data.trim().split('\r\n')
  expect(lines).toHaveLength(15)
  expect(lines.at(-1)).toContain('"198"')
  expect(data).not.toContain('"' + cin + '"')
})

test('a missing hyphen can be inserted at the caret after blank lines', async ({ page }) => {
  await input(page).fill('\n' + cin + '\n\n  aaa1234')
  await input(page).press('Control+Enter')
  await button(page, 'Edit line 4,').click()
  await page.keyboard.type('-')
  await expect(input(page)).toHaveValue('\n' + cin + '\n\n  aaa-1234')
  await expect(button(page, 'Invalid 0')).toBeVisible()
})

test('completing a short CIN and correcting two separate codes preserves the rest of the line', async ({ page }) => {
  await run(page, cin.slice(0, -1) + '\n\nU62013ZZ2023XYZ411571')
  await button(page, 'Edit line 1,').click()
  await page.keyboard.type('1')
  await expect(input(page)).toHaveValue(cin + '\n\nU62013ZZ2023XYZ411571')
  await button(page, 'Next issue').click()
  expect(await selected(page)).toBe('ZZ')
  await button(page, /^Unrecognised company type/).click()
  expect(await selected(page)).toBe('XYZ')
  await page.keyboard.type('PTC')
  await button(page, /^Unrecognised state code/).click()
  await page.keyboard.type('MH')
  await expect(input(page)).toHaveValue(cin + '\n\n' + cin)
  await expect(button(page, 'Duplicates 1')).toBeVisible()
})

test('10,000 entries, last line correction, paging and clearing', async ({ page }) => {
  const list = (cin + '\n').repeat(9999) + 'AAA-12😅4'
  // Exercise a real browser paste. Inserting each line as typed text has different performance.
  await page.context().grantPermissions(['clipboard-write'])
  await input(page).focus()
  await page.evaluate(value => navigator.clipboard.writeText(value), list)
  await page.keyboard.press('ControlOrMeta+v')
  await button(page, 'Check identifiers').click()
  await expect(button(page, 'All 10,000')).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveCount(25)
  await button(page, /^Next$/).click()
  await expect(page.locator('tbody tr').first().locator('.number')).toContainText('26')
  await button(page, 'Invalid 1').click()
  await button(page, 'Edit line 10000,').click()
  expect(await selected(page)).toBe('😅')
  await expect(page.locator('.gutter .current')).toBeInViewport()
  await page.keyboard.type('3')
  await expect(button(page, 'Invalid 0')).toBeVisible()
  await button(page, 'Clear all').click()
  await expect(input(page)).toHaveValue('')
})

test('bad characters and long input do not push results off-screen', async ({ page }) => {
  const lines = ['A'.repeat(50000), 'AAA-12O4', 'AAA-1234', 'AAA1234', 'AAA-１２３４', 'ZZZ-9999',
    'U12345DD2009GAP111111', 'U62013ZZ2023XYZ411571', 'U0155AKA1996PTC020016',
    'L26942TG1981PLC002887', 'U99999JK2007FTC000001', 'u62013mh2023ptc411571']
  await run(page, lines.join('\n'))
  for (const width of [320, 360, 390, 768, 900, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBe(width)
    expect(await page.locator('tbody tr').count()).toBe(lines.length)
    await expect(page.locator('tbody tr').nth(5)).toContainText('Valid format')
  }
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap the error, fix a character, then return to matching results', async ({ page }) => {
    await run(page, 'AAA-1234\n' + typo + '\nZZZ-9999')
    await expect(button(page, 'Invalid 1')).toBeInViewport()
    await button(page, 'Invalid 1').tap()
    await page.getByText(/digit at character/).last().tap()
    await expect(input(page)).toBeInViewport()
    expect(await selected(page)).toBe('O')
    await page.keyboard.type('0')
    await button(page, 'View results').tap()
    await expect(page.getByText(/No invalid entries/)).toBeInViewport()
    await button(page, 'Show all').tap()
    await expect(page.locator('tbody tr')).toHaveCount(3)
  })
})
