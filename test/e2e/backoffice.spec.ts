import { expect, Page, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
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
      '/signals/v1/private/me/': { id: 42 },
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
  const menu = page.getByRole('navigation', { name: 'Medewerkers' })
  await expect(menu.getByRole('link', { name: 'Overzicht' })).toHaveAttribute(
    'href',
    '/manage/incidents'
  )
  const category = page.getByRole('combobox', { name: 'Categorie' })

  await page
    .getByRole('textbox', { name: /Waar gaat het om/ })
    .fill('De afvalbak bij het bankje in het park is vol.')
  await expect(category).toHaveValue('overig/overig')
  await category.selectOption('afval/afvalbak')
  await page.getByRole('combobox', { name: 'Bron' }).selectOption('Telefoon')
  await page.getByRole('combobox', { name: 'Prioriteit' }).selectOption('high')
  await page.getByRole('combobox', { name: 'Type' }).selectOption('REQ')
  await expect(category).toHaveValue('afval/afvalbak')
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
  await expect(page.getByLabel('Bron')).toHaveValue('')
})

test('signing in with a draft returns to staff fields and changing category invalidates later steps', async ({
  page,
}) => {
  await setupStaff(page, {
    description: 'Kapotte afvalbak',
    last_completed_step: FormStep.STEP_3_CONTACT,
  })
  await page.goto('/nl/incident/samenvatting')
  await expect(page.getByRole('textbox')).toHaveValue('Kapotte afvalbak')
  await page.getByLabel('Categorie').selectOption('afval/afvalbak')
  await page.getByLabel('Bron').selectOption('Balie')
  await page.getByRole('button', { name: 'Volgende' }).click()
  await expect(page).toHaveURL(/incident\/vulaan/)
  for (const step of ['contact', 'samenvatting']) {
    await page.goto('/nl/incident/' + step)
    await expect(page.getByLabel('Categorie')).toHaveValue('afval/afvalbak')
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
  await expect(page.getByRole('combobox')).toHaveCount(0)
})
