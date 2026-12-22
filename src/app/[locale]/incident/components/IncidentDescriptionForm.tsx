'use client'

import * as z from 'zod'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { IncidentFormFooter } from '@/app/[locale]/incident/components/IncidentFormFooter'
import { usePathname, useRouter } from '@/routing/navigation'
import React, { useEffect, useId, useState } from 'react'
import { getCategoryForDescription } from '@/services/classification'
import { useFormStore } from '@/store/form_store'
import {
  ACCEPTED_IMAGE_TYPES,
  FileUpload,
  MAX_FILE_SIZE,
  MIN_FILE_SIZE,
} from '@/components/ui/upload/FileUpload'

import {
  Alert,
  Button,
  Paragraph,
  SpotlightSection,
  Fieldset,
  FieldsetLegend,
  FormFieldDescription,
  FormFieldErrorMessage,
  FormFieldTextarea,
} from '@/components/index'
import { getCurrentStep, getNextStepPath } from '@/lib/utils/stepper'
import { getAttachments } from '@/lib/utils/attachments'
import { clsx } from 'clsx'
import useDebounce from '@/hooks/useDebounce'
import { useConfig } from '@/contexts/ConfigContext'
import { RenderMarkdown } from '@/components/ui/RenderMarkdown'

import { useStaff } from './StaffContext'
import {
  getStaffOptions,
  priorities,
  reportTypes,
  StaffOptions,
} from '@/services/backoffice/options'
import { PriorityEnum } from '@/services/client'
import { StaffFields, StaffSource } from './StaffFields'

const MAX_DESCRIPTION_LENGTH = 1000

export const IncidentDescriptionForm = () => {
  const t = useTranslations('describe_report.form')
  const tStaff = useTranslations('backoffice')
  const session = useStaff()
  const [options, setOptions] = useState<StaffOptions | null | undefined>()
  const tReport = useTranslations('describe_report')
  const tGeneral = useTranslations('general')
  const { updateForm, formState } = useFormStore()
  const draft = formState.staff
  const currentCategory = `${formState.main_category}/${formState.sub_category}`
  const router = useRouter()
  const pathname = usePathname()
  const step = getCurrentStep(pathname)
  const descriptionId = useId()
  const errorMessageId = useId()
  const config = useConfig()
  const footerHelpText = tReport('alert.footer_help_text')

  useEffect(() => {
    router.prefetch('/incident/add')
  }, [router])

  const incidentDescriptionFormSchema = z.object({
    staff: z
      .object({
        category: z.string().refine((value) => options?.categories.has(value)),
        source: z.string().refine((value) => options?.sources.includes(value)),
        priority: z.enum(priorities),
        type: z.enum(reportTypes),
      })
      .optional(),
    description: z.string().trim().min(1, t('errors.textarea_required')),
    files: z
      .array(z.instanceof(File))
      .refine(
        (files) =>
          files.every((file) => ACCEPTED_IMAGE_TYPES.includes(file.type)),
        {
          message: t('errors.file_type_invalid'),
        }
      )
      .refine((files) => files.every((file) => file.size <= MAX_FILE_SIZE), {
        message: t('errors.file_size_too_large'),
      })
      .refine((files) => files.every((file) => file.size >= MIN_FILE_SIZE), {
        message: t('errors.file_size_too_small'),
      }),
  })

  const form = useForm<z.infer<typeof incidentDescriptionFormSchema>>({
    resolver: zodResolver(incidentDescriptionFormSchema),
    defaultValues: {
      staff: session
        ? {
            category: draft ? currentCategory : '',
            priority: draft?.priority ?? PriorityEnum.NORMAL,
            type: draft?.type ?? 'SIG',
          }
        : undefined,
      description: formState.description,
      files: getAttachments(formState.attachments),
    },
  })
  const { register, getFieldState, setValue } = form

  useEffect(() => {
    if (!session || options !== undefined) return
    let cancelled = false
    getStaffOptions(config.baseUrlApi, session, draft?.source)
      .catch(() => null)
      .then((result) => {
        if (!cancelled) setOptions(result)
      })
    return () => {
      cancelled = true
    }
  }, [session, config.baseUrlApi, options, draft?.source])

  const description = useWatch({ control: form.control, name: 'description' })
  const debouncedDescription = useDebounce(description, 100)

  useEffect(() => {
    if (!debouncedDescription) {
      return
    }
    const manualCategory = () => getFieldState('staff.category').isDirty
    if (session && (!options || draft || manualCategory())) return

    let cancelled = false

    async function fetchCategory() {
      const { main, sub } = await getCategoryForDescription(
        config.baseUrlApi,
        debouncedDescription
      )

      if (cancelled) return

      if (session) {
        const prediction = `${main}/${sub}`
        if (!manualCategory() && options?.categories.has(prediction)) {
          setValue('staff.category', prediction, { shouldValidate: true })
        }
        return
      }

      updateForm({
        ...useFormStore.getState().formState,
        main_category: main,
        sub_category: sub,
      })
    }

    fetchCategory()
    return () => {
      cancelled = true
    }
  }, [
    debouncedDescription,
    config.baseUrlApi,
    updateForm,
    session,
    options,
    draft,
    getFieldState,
    setValue,
  ])

  const onSubmit = (values: z.infer<typeof incidentDescriptionFormSchema>) => {
    const next = {
      ...formState,
      description: values.description,
      attachments: values.files,
      last_completed_step: Math.max(formState.last_completed_step, step),
    }
    if (values.description !== formState.description) next.selectedFeatures = []
    if (session) {
      if (!values.staff) return
      const { category, ...staff } = values.staff
      const choice = options?.categories.get(category)
      if (!choice) return
      next.staff = {
        ...staff,
        userId: session.userId,
        categoryLabel: choice.label,
      }
      next.main_category = choice.main
      next.sub_category = choice.sub
      if (!draft || category !== currentCategory)
        next.last_completed_step = step
      if (category !== currentCategory) {
        next.extra_properties = []
        next.selectedFeatures = []
      }
    }
    updateForm(next)

    const nextStep = getNextStepPath(step)
    if (nextStep != null) {
      router.push(nextStep)
    }
  }

  const invalidFiles = !!form.formState.errors.files?.message

  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-8 items-start"
      >
        {session && options === undefined && (
          <Paragraph role="status">{tStaff('loading')}</Paragraph>
        )}
        {options === null && (
          <Alert type="error" role="alert">
            <Paragraph>{tStaff('options_error')}</Paragraph>
            <Button
              type="button"
              purpose="secondary"
              onClick={() => setOptions(undefined)}
            >
              {tStaff('retry')}
            </Button>
          </Alert>
        )}
        {options && <StaffSource options={options} />}
        <div>
          <FormFieldTextarea
            rows={5}
            description={t('describe_textarea_description')}
            label={`${t('describe_textarea_heading')} (${tGeneral('form.required_short')})`}
            errorMessage={form.formState.errors.description?.message}
            invalid={Boolean(form.formState.errors.description?.message)}
            required={true}
            {...form.register('description')}
            maxLength={MAX_DESCRIPTION_LENGTH}
          />
          <Paragraph className="text-sm">
            {tGeneral('form.characters_count', {
              current: description?.length ?? 0,
              max: MAX_DESCRIPTION_LENGTH,
            })}
          </Paragraph>
        </div>
        {options && <StaffFields categories={options.categories} />}
        <Fieldset
          invalid={invalidFiles}
          aria-describedby={clsx(descriptionId, {
            [errorMessageId]: invalidFiles,
          })}
        >
          <FieldsetLegend>
            {`${t(session ? 'describe_upload_heading' : 'describe_textarea_heading')} (${tGeneral('form.not_required_short')})`}
          </FieldsetLegend>
          <FormFieldDescription id={descriptionId}>
            {t('describe_upload_description')}
          </FormFieldDescription>

          {invalidFiles && (
            <FormFieldErrorMessage id={errorMessageId}>
              {form.formState.errors.files?.message}
            </FormFieldErrorMessage>
          )}

          {/* @ts-ignore */}
          <FileUpload {...register('files', { required: false })} />
        </Fieldset>

        <IncidentFormFooter blockNext={!!session && !options} />
        {footerHelpText.trim() && (
          <SpotlightSection type="info" className="w-full">
            <RenderMarkdown text={footerHelpText} />
          </SpotlightSection>
        )}
      </form>
    </FormProvider>
  )
}
