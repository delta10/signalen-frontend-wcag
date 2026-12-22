import { expect, Page, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PriorityEnum } from '@/services/client'
import { FormStep } from '@/types/form'
import { FormStoreState } from '@/types/stores'
import { createSessionStorageFixture } from '@/store/form_store'

async function setupStaff(page: Page, draft: Partial<FormStoreState>) {
  const fixture = createSessionStorageFixture({
    coordinates: [52.09, 5.12],
    ...draft,
  })
  await page.addInitScript(({ form }) => {
    localStorage.setItem('accessToken', 'staff-token')
    if (!sessionStorage.getItem('form')) sessionStorage.setItem('form', form)
  }, fixture)
  await page.route('**/signals/**', (route) => {
    const request = route.request()
    const { pathname, searchParams } = new URL(request.url())
    if (pathname.includes('/private/')) {
      expect(request.headers().authorization).toBe('Bearer staff-token')
    } else {
      expect(request.headers().authorization).toBeUndefined()
    }
    const responses: Record<string, unknown> = {
      '/signals/v1/private/me/': { id: 42, is_superuser: true },
      '/signals/v1/private/search/':
        searchParams.get('page') === '1'
          ? {
              count: 2,
              results: [{ id: 14, id_display: 'SIG-14', text: 'Fiets' }],
              _links: { next: { href: '?page=2' } },
            }
          : {
              count: 2,
              results: [{ id: 15, id_display: 'SIG-15', text: 'Bakfiets' }],
              _links: { previous: { href: '?page=1' } },
            },
      '/signals/v1/private/sources/':
        searchParams.get('page') === '1'
          ? {
              results: [{ name: 'Telefoon' }],
              _links: { next: { href: '?page=2' } },
            }
          : { results: [{ name: 'Balie' }] },
      '/signals/v1/public/terms/categories/': {
        results: [
          {
            name: 'Afval',
            slug: 'afval',
            sub_categories: [{ name: 'Afvalbak', slug: 'afvalbak' }],
          },
          {
            name: 'Overig',
            slug: 'overig',
            sub_categories: [{ name: 'Overig', slug: 'overig' }],
          },
        ],
      },
      '/signals/category/prediction': { hoofdrubriek: [[], [0]] },
      '/signals/v1/public/questions/': { results: [] },
      '/signals/v1/private/signals/': { id: 123, id_display: 'SIG-123' },
    }
    return route.fulfill({ json: responses[pathname] ?? {} })
  })
}

test('staff can override classification and submit a private report', async ({
  page,
}) => {
  await setupStaff(page, {})
  await page.goto('/nl/incident')
  await expect(page.locator('.signalen-progress-bar')).toHaveAttribute(
    'value',
    '0.25'
  )
  const menu = page.getByRole('navigation', { name: 'Medewerkers' })
  await expect(menu.getByRole('link', { name: 'Overzicht' })).toHaveAttribute(
    'href',
    '/manage/incidents'
  )
  const category = page.getByRole('combobox', { name: 'Subcategorie' })

  await page
    .getByRole('textbox', { name: /Waar gaat het om/ })
    .fill('De afvalbak bij het bankje in het park is vol.')
  await expect(category).toHaveValue('Overig – Overig')
  await category.fill('Afvalbak')
  await page.getByRole('option', { name: 'Afval – Afvalbak' }).click()
  await page
    .getByRole('combobox', { name: 'Hoe komt de melding binnen?' })
    .selectOption('Telefoon')
  await expect(page.getByRole('radio', { name: 'Normaal' })).toBeChecked()
  await page.getByRole('radio', { name: 'Hoog' }).check()
  await expect(
    page.getByRole('radio', { name: 'Melding', exact: true })
  ).toBeChecked()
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
  await expect(page.getByLabel('Hoe komt de melding binnen?')).toHaveValue(
    'Telefoon'
  )
})

for (const flow of ['public', 'private']) {
  test(`${flow} submission shows validation errors and hides internal errors on retry`, async ({
    page,
  }) => {
    const draft = {
      description: 'Kapotte afvalbak',
      coordinates: [52.09, 5.12],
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

test('signing in with a draft returns to staff fields and changing category invalidates later steps', async ({
  page,
}) => {
  await setupStaff(page, {
    description: 'Kapotte afvalbak',
    last_completed_step: FormStep.STEP_3_CONTACT,
  })
  await page.goto('/nl/incident/samenvatting')
  await expect(page.getByRole('textbox')).toHaveValue('Kapotte afvalbak')
  const category = page.getByRole('combobox', { name: 'Subcategorie' })
  await category.fill('Afvalbak')
  await category.press('ArrowDown')
  await category.press('Enter')
  await expect(category).toHaveValue('Afval – Afvalbak')
  await page.getByLabel('Hoe komt de melding binnen?').selectOption('Balie')
  await page.getByRole('button', { name: 'Volgende' }).click()
  await expect(page).toHaveURL(/incident\/vulaan/)
  await page.evaluate(() =>
    localStorage.setItem('signalen.staff.42.source', 'Telefoon')
  )
  for (const step of ['contact', 'samenvatting']) {
    await page.goto('/nl/incident/' + step)
    await expect(page.getByLabel('Hoe komt de melding binnen?')).toHaveValue(
      'Balie'
    )
    await expect(
      page.getByRole('combobox', { name: 'Subcategorie' })
    ).toHaveValue('Afval – Afvalbak')
  }
})

test('rejected credentials do not expose staff fields', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('accessToken', 'expired'))
  await page.route('**/signals/v1/private/me/', (route) =>
    route.fulfill({ status: 401, json: {} })
  )
  await page.goto('/nl/incident')
  await expect(page.getByRole('textbox')).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Medewerkers' })
  ).toHaveCount(0)
  await expect(page.getByRole('searchbox')).toHaveCount(0)
  await expect(page.getByRole('combobox')).toHaveCount(0)
})

test('remembers only an available source for the current staff member', async ({
  page,
}) => {
  await setupStaff(page, {})
  await page.goto('/nl/incident')
  const source = page.getByLabel('Hoe komt de melding binnen?')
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

test('staff search links to the matching backoffice report', async ({
  page,
}) => {
  await setupStaff(page, {})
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
  await expect(
    page.getByRole('region', { name: 'Zoek meldingen' }).getByRole('status')
  ).toBeFocused()
  await page.getByRole('button', { name: 'Volgende resultaten' }).click()
  await expect(
    page.getByRole('link', { name: 'SIG-15 – Bakfiets' })
  ).toHaveAttribute('href', '/manage/incident/15')
  await page.getByRole('button', { name: 'Vorige resultaten' }).click()
  await expect(result).toBeVisible()
  await result.press('Escape')
  await expect(result).toHaveCount(0)
  await expect(search).toHaveValue('')
  await expect(search).toBeFocused()
  await expect(page.getByRole('textbox')).toHaveValue('Mijn melding')
})

test('staff fields identify missing source and subcategory', async ({
  page,
}) => {
  await setupStaff(page, {})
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
  const source = page.getByLabel('Hoe komt de melding binnen?')
  const category = page.getByRole('combobox', { name: 'Subcategorie' })
  await expect(source).toBeVisible()
  await category.click()
  await expect(
    page.getByRole('option', { name: 'Afval – Afvalbak' })
  ).toBeVisible()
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

test('mobile staff menu reveals search and links and returns focus on Escape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setupStaff(page, {})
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
