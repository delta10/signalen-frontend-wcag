'use client'

import * as z from 'zod'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { IncidentFormFooter } from '@/app/[locale]/incident/components/IncidentFormFooter'
import { usePathname, useRouter } from '@/routing/navigation'
import React, { useEffect, useId } from 'react'
import { getCategoryForDescription } from '@/services/classification'
import { useFormStore } from '@/store/form_store'
import {
  ACCEPTED_IMAGE_TYPES,
  FileUpload,
  MAX_FILE_SIZE,
  MIN_FILE_SIZE,
} from '@/components/ui/upload/FileUpload'

import {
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

import { useStaffFields } from './useStaffFields'
import { StaffFields, StaffSource } from './StaffFields'

const MAX_DESCRIPTION_LENGTH = 1000

export const IncidentDescriptionForm = () => {
  const t = useTranslations('describe_report.form')
  const tReport = useTranslations('describe_report')
  const tGeneral = useTranslations('general')
  const { updateForm, formState } = useFormStore()
  const staff = useStaffFields(formState)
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
    staff: staff?.schema ?? z.undefined(),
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
      staff: staff?.defaultValues,
      description: formState.description,
      files: getAttachments(formState.attachments),
    },
  })
  const { register, getFieldState, setValue } = form

  const description = useWatch({ control: form.control, name: 'description' })
  const debouncedDescription = useDebounce(description, 100)
  const staffCategories = staff?.options?.categories
  const skipPrediction = staff?.skipPrediction

  useEffect(() => {
    if (!debouncedDescription || skipPrediction) {
      return
    }
    const manualCategory = () => getFieldState('staff.category').isDirty
    if (staffCategories && manualCategory()) return

    let cancelled = false

    async function fetchCategory() {
      const { main, sub } = await getCategoryForDescription(
        config.baseUrlApi,
        debouncedDescription
      )

      if (cancelled) return

      if (staffCategories) {
        const prediction = `${main}/${sub}`
        if (!manualCategory() && staffCategories.has(prediction)) {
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
    staffCategories,
    skipPrediction,
    getFieldState,
    setValue,
  ])

  const onSubmit = (values: z.infer<typeof incidentDescriptionFormSchema>) => {
    const staffUpdates = staff?.getUpdates(values.staff)
    if (staff && !staffUpdates) return

    updateForm({
      ...formState,
      description: values.description,
      attachments: values.files,
      selectedFeatures:
        values.description !== formState.description
          ? []
          : formState.selectedFeatures,
      last_completed_step: Math.max(formState.last_completed_step, step),
      ...staffUpdates,
    })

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
        {staff && <StaffSource options={staff.options} retry={staff.retry} />}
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
        {staffCategories && <StaffFields categories={staffCategories} />}
        <Fieldset
          invalid={invalidFiles}
          aria-describedby={clsx(descriptionId, {
            [errorMessageId]: invalidFiles,
          })}
        >
          <FieldsetLegend>
            {`${t(staff ? 'describe_upload_heading' : 'describe_textarea_heading')} (${tGeneral('form.not_required_short')})`}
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

        <IncidentFormFooter blockNext={!!staff && !staff.options} />
        {footerHelpText.trim() && (
          <SpotlightSection type="info" className="w-full">
            <RenderMarkdown text={footerHelpText} />
          </SpotlightSection>
        )}
      </form>
    </FormProvider>
  )
}
