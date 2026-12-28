import { PriorityEnum } from '@/services/client'
import type { ParentCategory } from '@/types/category'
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

export async function getStaffOptions(
  baseUrl: string,
  session: StaffSession,
  source?: string
) {
  const api = createSignalsClient(baseUrl).v1
  const [categories, sources] = await Promise.all([
    allPages((page) => api.v1PublicTermsCategoriesList(page, 100)),
    allPages((page) => session.api.v1PrivateSourcesList(true, true, page, 100)),
  ])

  // The generated schema incorrectly describes sub_categories as a string.
  const groups = categories as unknown as ParentCategory[]
  const choices = groups.flatMap((main) =>
    (main.sub_categories ?? [])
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

  const sourceKey = `signalen.staff.${session.userId}.source`
  const saved = source ?? localStorage.getItem(sourceKey)
  return {
    categories: new Map(choices.map((choice) => [choice.value, choice])),
    sources: sourceNames,
    sourceKey,
    defaultSource: saved && sourceNames.includes(saved) ? saved : '',
  }
}

export type StaffOptions = Awaited<ReturnType<typeof getStaffOptions>>
