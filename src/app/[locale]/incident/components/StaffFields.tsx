import { useId, ReactNode } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import {
  Fieldset,
  FieldsetLegend,
  FormField,
  FormLabel,
  Select,
} from '@/components'
import {
  priorities,
  reportTypes,
  StaffOptions,
} from '@/services/backoffice/options'

export function StaffFields({ options }: { options: StaffOptions }) {
  const t = useTranslations('backoffice')
  const general = useTranslations('general.form')
  const { register } = useFormContext()
  const id = useId()

  function field(
    name: 'category' | 'source' | 'priority' | 'type',
    children: ReactNode
  ) {
    const fieldId = `${id}-${name}`
    return (
      <FormField className="min-w-0">
        <FormLabel htmlFor={fieldId}>{t(name)}</FormLabel>
        <Select
          id={fieldId}
          required
          className="w-full !appearance-auto mt-1"
          {...register(`staff.${name}`)}
        >
          {children}
        </Select>
      </FormField>
    )
  }

  return (
    <Fieldset className="w-full min-w-0">
      <FieldsetLegend>
        {t('details')} ({general('required_short')})
      </FieldsetLegend>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {field(
          'category',
          <>
            <option value="">{t('choose_category')}</option>
            {options.categories.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </>
        )}
        {field(
          'source',
          <>
            <option value="">{t('choose_source')}</option>
            {options.sources.map((source) => (
              <option key={source}>{source}</option>
            ))}
          </>
        )}
        {field(
          'priority',
          priorities.map((value) => (
            <option key={value} value={value}>
              {t(`priorities.${value}`)}
            </option>
          ))
        )}
        {field(
          'type',
          reportTypes.map((value) => (
            <option key={value} value={value}>
              {t(`types.${value}`)}
            </option>
          ))
        )}
      </div>
    </Fieldset>
  )
}
