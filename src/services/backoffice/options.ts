import { CategoryHAL, ParentCategoryHAL, PriorityEnum } from '@/services/client'
import { createSignalsClient } from '@/services/client/api-client'
import type { StaffSession } from './session'

export const priorities = [
  PriorityEnum.HIGH,
  PriorityEnum.NORMAL,
  PriorityEnum.LOW,
] as const
export const reportTypes = ['SIG', 'REQ', 'QUE', 'COM', 'MAI'] as const

async function allPages<T>(
  load: (page: number) => Promise<{
    results?: T[]
    _links?: { next?: { href?: string | null } }
  }>
) {
  const results: T[] = []
  for (let page = 1; ; page++) {
    const response = await load(page)
    results.push(...(response.results ?? []))
    if (!response._links?.next?.href) return results
  }
}

export async function getStaffOptions(baseUrl: string, session: StaffSession) {
  const api = createSignalsClient(baseUrl).v1
  const [categories, sources] = await Promise.all([
    allPages((page) => api.v1PublicTermsCategoriesList(page, 100)),
    allPages((page) => session.api.v1PrivateSourcesList(true, true, page, 100)),
  ])

  // The generated schema incorrectly describes sub_categories as a string.
  type CategoryGroup = Pick<ParentCategoryHAL, 'name' | 'slug'> & {
    sub_categories: CategoryHAL[]
  }
  const groups = categories as unknown as CategoryGroup[]
  const choices = groups.flatMap((main) =>
    main.sub_categories
      .filter((sub) => sub.is_active !== false)
      .map((sub) => ({
        main: main.slug,
        sub: sub.slug,
        value: `${main.slug}/${sub.slug}`,
        label: `${main.name} – ${sub.name}`,
      }))
  )
  const sourceNames = sources.map((source) => source.name)
  if (!choices.length || !sourceNames.length)
    throw new Error('Missing staff options')

  return { categories: choices, sources: sourceNames }
}

export type StaffOptions = Awaited<ReturnType<typeof getStaffOptions>>
