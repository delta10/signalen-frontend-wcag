import { Fragment, useId, useState } from 'react'
import { useController, useFormContext } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Description,
  Field,
} from '@headlessui/react'
import { IconChevronDown } from '@tabler/icons-react'
import {
  FormField,
  FormFieldErrorMessage,
  FormLabel,
  Listbox,
  ListboxOption,
  Select,
  StatusText,
  Textbox,
} from '@/components'
import { RadioGroupNLDS } from '@/components/ui/RadioGroupNLDS'
import {
  priorities,
  reportTypes,
  StaffOptions,
} from '@/services/backoffice/options'
import { useStaff } from './StaffContext'

export function StaffSource({ sources }: Pick<StaffOptions, 'sources'>) {
  const t = useTranslations('backoffice')
  const id = useId()
  const session = useStaff()
  const {
    field: { onChange, ...source },
    fieldState: { invalid },
  } = useController({ name: 'staff.source' })
  return (
    <FormField className="w-full" invalid={invalid}>
      <FormLabel htmlFor={id}>{t('source_question')}</FormLabel>
      <Select
        id={id}
        required
        className="block w-full !max-w-full !appearance-auto mt-3"
        {...source}
        invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => {
          onChange(event)
          const value = event.target.value
          if (session && sources.includes(value)) {
            localStorage.setItem(sourceKey(session.userId), value)
          }
        }}
      >
        <option value="">{t('choose_source')}</option>
        {sources.map((source) => (
          <option key={source}>{source}</option>
        ))}
      </Select>
      {invalid && (
        <FormFieldErrorMessage id={`${id}-error`}>
          {t('source_required')}
        </FormFieldErrorMessage>
      )}
    </FormField>
  )
}

export const sourceKey = (userId: number) => `signalen.staff.${userId}.source`

export function StaffFields({ categories }: Pick<StaffOptions, 'categories'>) {
  const t = useTranslations('backoffice')
  const { register } = useFormContext()
  const {
    field: { value: category, onChange, onBlur, ref: categoryRef },
    fieldState,
  } = useController({ name: 'staff.category' })
  const [query, setQuery] = useState('')
  const id = useId()
  const filtered = categories.filter(({ label }) =>
    label.toLowerCase().includes(query.trim().toLowerCase())
  )

  function radios(name: 'priority' | 'type', values: readonly string[]) {
    const { ref, ...input } = register(`staff.${name}`)
    return (
      <RadioGroupNLDS
        aria-describedby={undefined}
        required
        label={name === 'priority' ? t('urgency_question') : t('type')}
        options={values.map((value) => ({
          ...input,
          inputRef: ref,
          value,
          label: t(`${name === 'priority' ? 'priorities' : 'types'}.${value}`),
        }))}
      />
    )
  }

  return (
    <>
      <Field as={FormField} className="w-full" invalid={fieldState.invalid}>
        <FormLabel htmlFor={id}>{t('category')}</FormLabel>
        <Combobox
          immediate
          value={category}
          onChange={(value) => onChange(value ?? '')}
          onClose={() => setQuery('')}
        >
          <div className="relative mt-3">
            <ComboboxInput
              as={Textbox}
              className="w-full !max-w-full !pr-12"
              id={id}
              ref={categoryRef}
              onBlur={onBlur}
              autoComplete="off"
              required
              invalid={fieldState.invalid}
              placeholder={t('choose_category')}
              displayValue={(value: string) =>
                categories.find((c) => c.value === value)?.label ?? ''
              }
              onChange={(event) => setQuery(event.target.value)}
            />
            <ComboboxButton
              className="absolute inset-y-0 right-0 px-3"
              aria-label={t('choose_category')}
            >
              <IconChevronDown aria-hidden size={20} />
            </ComboboxButton>
          </div>
          <ComboboxOptions
            as={Listbox}
            anchor="bottom"
            className="z-50 overflow-y-auto [--anchor-max-height:16rem] [--utrecht-listbox-inline-size:var(--input-width)]"
          >
            {filtered.map(({ value, label }) => (
              <ComboboxOption as={Fragment} key={value} value={value}>
                {({ focus }) => (
                  <ListboxOption active={focus}>{label}</ListboxOption>
                )}
              </ComboboxOption>
            ))}
            {!filtered.length && (
              <ComboboxOption as={ListboxOption} disabled value="">
                <StatusText>{t('no_categories')}</StatusText>
              </ComboboxOption>
            )}
          </ComboboxOptions>
        </Combobox>
        {fieldState.invalid && (
          <Description as={FormFieldErrorMessage}>
            {t('category_required')}
          </Description>
        )}
      </Field>
      {radios('priority', priorities)}
      {radios('type', reportTypes)}
    </>
  )
}
