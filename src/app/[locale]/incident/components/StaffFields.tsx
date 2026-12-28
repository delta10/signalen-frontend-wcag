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
  Alert,
  Button,
  Paragraph,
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

export function StaffSource({
  options,
  retry,
}: {
  options: StaffOptions | null | undefined
  retry: () => void
}) {
  const t = useTranslations('backoffice')
  if (options === undefined)
    return <Paragraph role="status">{t('loading')}</Paragraph>
  if (!options)
    return (
      <Alert type="error" role="alert">
        <Paragraph>{t('options_error')}</Paragraph>
        <Button type="button" purpose="secondary" onClick={retry}>
          {t('retry')}
        </Button>
      </Alert>
    )
  return <SourceSelect options={options} />
}

function SourceSelect({ options }: { options: StaffOptions }) {
  const { sources, sourceKey } = options
  const t = useTranslations('backoffice')
  const id = useId()
  const {
    field,
    fieldState: { invalid },
  } = useController({
    name: 'staff.source',
    defaultValue: options.defaultSource,
  })

  return (
    <FormField className="w-full" invalid={invalid}>
      <FormLabel htmlFor={id}>{t('source_question')}</FormLabel>
      <Select
        {...field}
        id={id}
        required
        className="block w-full !max-w-full !appearance-auto mt-3"
        invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => {
          field.onChange(event)
          const source = event.target.value
          if (sources.includes(source)) localStorage.setItem(sourceKey, source)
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

export function StaffFields({ categories }: Pick<StaffOptions, 'categories'>) {
  const t = useTranslations('backoffice')
  const { register } = useFormContext()
  const {
    field: { value: category, onChange, onBlur, ref: categoryRef },
    fieldState: { invalid },
  } = useController({ name: 'staff.category' })
  const [query, setQuery] = useState('')
  const id = useId()
  const filtered = [...categories.values()].filter(({ label }) =>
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
      <Field as={FormField} className="w-full" invalid={invalid}>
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
              invalid={invalid}
              placeholder={t('choose_category')}
              displayValue={(value: string) =>
                categories.get(value)?.label ?? ''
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
        {invalid && (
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
