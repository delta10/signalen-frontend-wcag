import { useEffect, useState } from 'react'
import * as z from 'zod'
import { useConfig } from '@/contexts/ConfigContext'
import {
  getStaffOptions,
  priorities,
  reportTypes,
  StaffOptions,
} from '@/services/backoffice/options'
import { PriorityEnum } from '@/services/client'
import { FormStep } from '@/types/form'
import type { FormStoreState } from '@/types/stores'
import { useStaff } from './StaffContext'

export function useStaffFields(formState: FormStoreState) {
  const session = useStaff()
  const { baseUrlApi } = useConfig()
  const draft = formState.staff
  const [options, setOptions] = useState<StaffOptions | null>()

  useEffect(() => {
    if (!session || options !== undefined) return
    let cancelled = false
    getStaffOptions(baseUrlApi, session, draft?.source)
      .catch(() => null)
      .then((result) => {
        if (!cancelled) setOptions(result)
      })
    return () => {
      cancelled = true
    }
  }, [session, baseUrlApi, options, draft?.source])

  if (!session) return null

  const currentCategory = `${formState.main_category}/${formState.sub_category}`
  const schema = z.object({
    category: z.string().refine((value) => options?.categories.has(value)),
    source: z.string().refine((value) => options?.sources.includes(value)),
    priority: z.enum(priorities),
    type: z.enum(reportTypes),
  })

  return {
    options,
    retry: () => setOptions(undefined),
    schema,
    defaultValues: {
      category: draft ? currentCategory : '',
      priority: draft?.priority ?? PriorityEnum.NORMAL,
      type: draft?.type ?? 'SIG',
    },
    skipPrediction: !options || !!draft,
    getUpdates(values: z.infer<typeof schema> | undefined) {
      if (!values) return
      const { category, ...staff } = values
      const choice = options?.categories.get(category)
      if (!choice) return

      const updates: Partial<FormStoreState> = {
        staff: {
          ...staff,
          userId: session.userId,
          categoryLabel: choice.label,
        },
        main_category: choice.main,
        sub_category: choice.sub,
      }
      if (!draft || category !== currentCategory)
        updates.last_completed_step = FormStep.STEP_1_DESCRIPTION
      if (category !== currentCategory) {
        updates.extra_properties = []
        updates.selectedFeatures = []
      }
      return updates
    },
  }
}
