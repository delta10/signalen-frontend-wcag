import { expect, Page, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PriorityEnum } from '@/services/client'
import { FormStep } from '@/types/form'
import { FormStoreState } from '@/types/stores'
import { createSessionStorageFixture } from '@/store/form_store'

const sourceLabel = 'Hoe komt de melding binnen?'
const categoryLabel = 'Subcategorie'
const description = 'De afvalbak bij het bankje in het park is vol.'
const coordinates = [52.09, 5.12]

function categoryFixture(name: string, sub: string) {
  return {
    name,
    slug: name.toLowerCase(),
    sub_categories: [{ name: sub, slug: sub.toLowerCase() }],
  }
}

async function setupStaff(page: Page, draft: Partial<FormStoreState> = {}) {
  const fixture = createSessionStorageFixture({ coordinates, ...draft })
  await page.addInitScript(({ form }) => {
    localStorage.setItem('accessToken', 'staff-token')
    if (!sessionStorage.getItem('form')) sessionStorage.setItem('form', form)
  }, fixture)
  await page.route('**/signals/**', (route) => {
    const request = route.request()
    const { pathname, searchParams } = new URL(request.url())
    const privateApi = pathname.includes('/private/')
    expect(request.headers().authorization).toBe(
      privateApi ? 'Bearer staff-token' : undefined
    )
    const first = searchParams.get('page') === '1'
    const report = first
      ? { id: 14, id_display: 'SIG-14', text: 'Fiets' }
      : { id: 15, id_display: 'SIG-15', text: 'Bakfiets' }
    const next = { next: { href: '?page=2' } }
    const responses: Record<string, unknown> = {
      '/signals/v1/private/me/': { id: 42, is_superuser: true },
      '/signals/v1/private/search/': {
        count: 2,
        results: [report],
        _links: first ? next : { previous: { href: '?page=1' } },
      },
      '/signals/v1/private/sources/': {
        results: [{ name: first ? 'Telefoon' : 'Balie' }],
        _links: first ? next : {},
      },
      '/signals/v1/public/terms/categories/': {
        results: [
          categoryFixture('Afval', 'Afvalbak'),
          categoryFixture('Overig', 'Overig'),
        ],
      },
      '/signals/category/prediction': { hoofdrubriek: [[], [0]] },
      '/signals/v1/public/questions/': { results: [] },
      '/signals/v1/private/signals/': { id: 123, id_display: 'SIG-123' },
    }
    return route.fulfill({ json: responses[pathname] ?? {} })
  })
}

test('staff can override and submit a private report', async ({ page }) => {
  await setupStaff(page)
  await page.goto('/nl/incident')
  const progress = page.locator('.signalen-progress-bar')
  await expect(progress).toHaveAttribute('value', '0.25')
  const menu = page.getByRole('navigation', { name: 'Medewerkers' })
  const overview = menu.getByRole('link', { name: 'Overzicht' })
  await expect(overview).toHaveAttribute('href', '/manage/incidents')
  const category = page.getByRole('combobox', { name: categoryLabel })

  await page
    .getByRole('textbox', { name: /Waar gaat het om/ })
    .fill(description)
  await expect(category).toHaveValue('Overig – Overig')
  await category.fill('Afvalbak')
  await page.getByRole('option', { name: 'Afval – Afvalbak' }).click()
  const source = page.getByRole('combobox', { name: sourceLabel })
  await source.selectOption('Telefoon')
  await expect(page.getByRole('radio', { name: 'Normaal' })).toBeChecked()
  await page.getByRole('radio', { name: 'Hoog' }).check()
  const type = page.getByRole('radio', { name: 'Melding', exact: true })
  await expect(type).toBeChecked()
  await page.getByRole('radio', { name: 'Aanvraag' }).check()
  await expect(category).toHaveValue('Afval – Afvalbak')
  const scan = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(scan.violations).toEqual([])
  const next = page.getByRole('button', { name: 'Volgende' })
  const questions = page.waitForRequest('**/signals/v1/public/questions/**')
  await next.click()
  const query = new URL((await questions).url()).searchParams
  expect(query.get('main_slug')).toBe('afval')
  expect(query.get('sub_slug')).toBe('afvalbak')
  await next.click()
  await expect(page).toHaveURL(/incident\/contact/)
  await next.click()
  for (const text of ['Afval – Afvalbak', 'Telefoon', 'Hoog', 'Aanvraag']) {
    await expect(page.getByText(text, { exact: true })).toBeVisible()
  }
  const submission = page.waitForRequest('**/signals/v1/private/signals/')
  await page.getByRole('button', { name: 'Verstuur' }).click()
  expect((await submission).postDataJSON()).toMatchObject({
    location: {
      geometrie: { type: 'Point', coordinates: [5.12, 52.09] },
      address: null,
    },
    source: 'Telefoon',
    priority: { priority: 'high' },
    type: { code: 'REQ' },
    category: {
      sub_category: expect.stringMatching(
        /categories\/afval\/sub_categories\/afvalbak$/
      ),
    },
  })
  await expect(page.getByText('SIG-123')).toBeVisible()
  await menu.getByRole('link', { name: 'Melden' }).click()
  await expect(page.getByRole('textbox')).toHaveValue('')
  await expect(source).toHaveValue('Telefoon')
})

for (const flow of ['public', 'private']) {
  test(`${flow} shows only validation errors`, async ({ page }) => {
    const draft = {
      description,
      coordinates,
      last_completed_step: FormStep.STEP_3_CONTACT,
    }
    if (flow === 'private') {
      await setupStaff(page, {
        ...draft,
        staff: {
          userId: 42,
          categoryLabel: 'Overig – Overig',
          source: 'Telefoon',
          priority: PriorityEnum.NORMAL,
          type: 'SIG',
        },
      })
    } else {
      await page.addInitScript(({ form }) => {
        sessionStorage.setItem('form', form)
      }, createSessionStorageFixture(draft))
    }
    const endpoint = `**/signals/v1/${flow}/signals/`
    await page.route(endpoint, (route) =>
      route.fulfill({
        status: 400,
        json: { location: { location: 'Niet-bestaand adres.' } },
      })
    )
    await page.goto('/nl/incident/samenvatting')
    const submit = page.getByRole('button', { name: 'Verstuur' })
    const alert = page
      .getByRole('alert')
      .filter({ hasText: 'Versturen mislukt' })
    await submit.click()
    await expect(alert).toContainText('Niet-bestaand adres.')

    await page.route(endpoint, (route) =>
      route.fulfill({
        status: 500,
        json: { detail: 'Internal exception' },
      })
    )
    await submit.click()
    await expect(alert).toContainText('Wegens een technische fout')
    await expect(alert).not.toContainText('Internal exception')
    await expect(alert).not.toContainText('Niet-bestaand adres.')
  })
}

test('a category change invalidates later draft steps', async ({ page }) => {
  await setupStaff(page, {
    description,
    last_completed_step: FormStep.STEP_3_CONTACT,
  })
  await page.goto('/nl/incident/samenvatting')
  await expect(page.getByRole('textbox')).toHaveValue(description)
  const category = page.getByRole('combobox', { name: categoryLabel })
  await category.fill('Afvalbak')
  await category.press('ArrowDown')
  await category.press('Enter')
  await expect(category).toHaveValue('Afval – Afvalbak')
  await page.getByLabel(sourceLabel).selectOption('Balie')
  await page.getByRole('button', { name: 'Volgende' }).click()
  await expect(page).toHaveURL(/incident\/vulaan/)
  await page.evaluate(() =>
    localStorage.setItem('signalen.staff.42.source', 'Telefoon')
  )
  for (const step of ['contact', 'samenvatting']) {
    await page.goto('/nl/incident/' + step)
    await expect(page.getByLabel(sourceLabel)).toHaveValue('Balie')
    await expect(category).toHaveValue('Afval – Afvalbak')
  }
})

test('rejected credentials do not expose staff fields', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('accessToken', 'expired'))
  await page.route('**/signals/v1/private/me/', (route) =>
    route.fulfill({ status: 401, json: {} })
  )
  await page.goto('/nl/incident')
  await expect(page.getByRole('textbox')).toBeVisible()
  const menu = page.getByRole('navigation', { name: 'Medewerkers' })
  await expect(menu).toHaveCount(0)
  await expect(page.getByRole('searchbox')).toHaveCount(0)
  await expect(page.getByRole('combobox')).toHaveCount(0)
})

test('remembers an available source per user', async ({ page }) => {
  await setupStaff(page)
  await page.goto('/nl/incident')
  const source = page.getByLabel(sourceLabel)
  await source.selectOption('Balie')
  await source.selectOption('Telefoon')
  await page.reload()
  await expect(source).toHaveValue('Telefoon')
  await page.evaluate(() => {
    localStorage.setItem('signalen.staff.42.source', 'Removed')
    localStorage.setItem('signalen.staff.43.source', 'Balie')
  })
  await page.reload()
  await expect(source).toHaveValue('')
})

test('staff search links to matching reports', async ({ page }) => {
  await setupStaff(page)
  await page.goto('/nl/incident')
  const search = page.getByRole('searchbox')
  await page.getByRole('textbox').fill('Mijn melding')
  const header = page.getByRole('banner')
  const before = await header.boundingBox()
  const request = page.waitForRequest('**/signals/v1/private/search/**')
  await search.fill('Fiets')
  expect(new URL((await request).url()).searchParams.get('q')).toBe('Fiets')
  const result = page.getByRole('link', { name: 'SIG-14 – Fiets' })
  await expect(result).toHaveAttribute('href', '/manage/incident/14')
  await expect(search).toBeFocused()
  await expect(result).toBeVisible()
  expect(await header.boundingBox()).toEqual(before)
  await page.getByRole('textbox').click()
  await expect(result).toBeHidden()
  await search.click()
  await expect(result).toBeVisible()
  await search.press('Enter')
  const results = page.getByRole('region', { name: 'Zoek meldingen' })
  await expect(results.getByRole('status')).toBeFocused()
  await page.getByRole('button', { name: 'Volgende resultaten' }).click()
  const second = page.getByRole('link', { name: 'SIG-15 – Bakfiets' })
  await expect(second).toHaveAttribute('href', '/manage/incident/15')
  await page.getByRole('button', { name: 'Vorige resultaten' }).click()
  await expect(result).toBeVisible()
  await result.press('Escape')
  await expect(result).toHaveCount(0)
  await expect(search).toHaveValue('')
  await expect(search).toBeFocused()
  await expect(page.getByRole('textbox')).toHaveValue('Mijn melding')
})

test('staff must choose a source and subcategory', async ({ page }) => {
  await setupStaff(page)
  await page.route('**/signals/category/prediction', (route) =>
    route.fulfill({
      json: {
        hoofdrubriek: [['/terms/categories/unknown'], [1]],
        subrubriek: [[], [0]],
      },
    })
  )
  await page.goto('/nl/incident')
  await page.getByRole('textbox').fill('Er staat een fiets in het park.')
  const source = page.getByLabel(sourceLabel)
  const category = page.getByRole('combobox', { name: categoryLabel })
  await expect(source).toBeVisible()
  await category.click()
  const option = page.getByRole('option', { name: 'Afval – Afvalbak' })
  await expect(option).toBeVisible()
  await category.press('Escape')
  await page.getByRole('button', { name: 'Volgende' }).click()
  await expect(source).toHaveAttribute('aria-invalid', 'true')
  await expect(source).toHaveAccessibleDescription(
    'Kies een bron uit de lijst.'
  )
  await expect(category).toHaveAttribute('aria-invalid', 'true')
  await expect(category).toHaveAccessibleDescription(
    'Kies een subcategorie uit de lijst.'
  )
})

test('Escape closes search then the mobile menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setupStaff(page)
  await page.goto('/nl/incident')
  const toggle = page.getByRole('button', { name: 'Menu' })
  const search = page.getByRole('searchbox')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(search).toBeHidden()
  await toggle.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(search).toBeVisible()
  await expect(page.getByRole('link', { name: 'Overzicht' })).toBeVisible()
  await search.fill('Fiets')
  const result = page.getByRole('link', { name: 'SIG-14 – Fiets' })
  await expect(result).toBeVisible()
  await search.press('Escape')
  await expect(result).toBeHidden()
  await expect(search).toBeFocused()
  await search.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(search).toBeHidden()
  await toggle.click()
  await page.getByRole('link', { name: 'Melden', exact: true }).click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})
