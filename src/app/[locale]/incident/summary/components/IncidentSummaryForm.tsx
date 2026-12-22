'use client'

import { IncidentFormFooter } from '@/app/[locale]/incident/components/IncidentFormFooter'
import { useLocale, useTranslations } from 'next-intl'
import { Divider } from '@/components/ui/Divider'
import { ReactNode, useEffect, useMemo, useState } from 'react'
import { useStaff } from '@/app/[locale]/incident/components/StaffContext'
import { stepToPath, usePathname, useRouter } from '@/routing/navigation'
import { getSubmissionErrors, submitSignal } from '@/services/signals/submit'
import { useFormStore } from '@/store/form_store'
import { Paragraph, Heading } from '@/components/index'
import PreviewFile from '@/components/ui/upload/PreviewFile'
import { SubmitAlert } from '@/app/[locale]/incident/summary/components/SubmitAlert'
import { NextLinkWrapper } from '@/components/ui/NextLinkWrapper'
import { FormStep } from '@/types/form'
import { LocationMap } from '@/components/ui/LocationMap'
import { getCurrentStep } from '@/lib/utils/stepper'
import { getAttachments } from '@/lib/utils/attachments'
import { useConfig } from '@/contexts/ConfigContext'
import { ParagraphOrList } from '@/components/ui/ParagraphOrList'
import {
  coords2degreeMinuteSecondsFlat,
  isCoordinatesTuple,
} from '@/lib/utils/format-coordinates'
import {
  SummaryGrid,
  SummaryGridHeading,
  SummaryGridLink,
  SummaryGridMain,
} from './SummaryGrid'
import { getLocationDisplayName } from '@/services/location/address'

const IncidentSummaryForm = () => {
  const t = useTranslations('describe_summary')
  const session = useStaff()
  const tStaff = useTranslations('backoffice')
  const tStepReport = useTranslations('describe_report')
  const tStepAdd = useTranslations('describe_add')
  const tStepContact = useTranslations('describe_contact')
  const { updateForm, formState } = useFormStore()
  const { staff } = formState
  const router = useRouter()
  const [errors, setErrors] = useState<string[] | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const pathname = usePathname()
  const step = getCurrentStep(pathname)
  const config = useConfig()
  const locale = useLocale()

  useEffect(() => {
    router.prefetch('/incident/thankyou')
  }, [router])

  const files = useMemo(
    () => getAttachments(formState.attachments),
    [formState.attachments]
  )

  const handleSignalSubmit = async () => {
    setErrors(null)
    setLoading(true)
    try {
      const number = await submitSignal(
        config.baseUrlApi,
        formState,
        session,
        files
      )
      updateForm({
        ...formState,
        sig_number: number,
        last_completed_step: Math.max(formState.last_completed_step, step),
      })
      router.push(stepToPath[FormStep.STEP_5_THANK_YOU])
    } catch (error) {
      setErrors(getSubmissionErrors(error))
    } finally {
      setLoading(false)
    }
  }

  const numberFormat = new Intl.NumberFormat(locale)
  const unitDisplay: 'short' | 'long' = 'long'
  const coordinates = isCoordinatesTuple(formState.coordinates)
    ? coords2degreeMinuteSecondsFlat(formState.coordinates)
    : null

  return (
    <div className="flex flex-col gap-8">
      <Paragraph appearance="lead">{t('description')}</Paragraph>

      <Divider />

      <SummaryGrid>
        <SummaryGridHeading>
          <Heading level={2}>
            {t('step_marker', { step: 1 })} {tStepReport('heading')}
          </Heading>
        </SummaryGridHeading>
        <SummaryGridMain className="flex flex-col gap-4">
          {staff && (
            <IncidentSummaryFormItem
              title={tStaff('source')}
              value={staff.source}
            />
          )}
          <IncidentSummaryFormItem
            title={tStepReport('form.describe_textarea_heading')}
            value={formState.description}
          />
          {staff && (
            <>
              <IncidentSummaryFormItem
                title={tStaff('category')}
                value={staff.categoryLabel}
              />
              <IncidentSummaryFormItem
                title={tStaff('priority')}
                value={tStaff(`priorities.${staff.priority}`)}
              />
              <IncidentSummaryFormItem
                title={tStaff('type')}
                value={tStaff(`types.${staff.type}`)}
              />
            </>
          )}
          {files.length > 0 && (
            <IncidentSummaryFormAttachments
              title={tStepReport('form.describe_upload_heading')}
              attachments={files}
            />
          )}
        </SummaryGridMain>
        <SummaryGridLink>
          <NextLinkWrapper href={stepToPath[FormStep.STEP_1_DESCRIPTION]}>
            {t('edit_step_report')}
          </NextLinkWrapper>
        </SummaryGridLink>
      </SummaryGrid>

      <Divider />

      <SummaryGrid>
        <SummaryGridHeading>
          <Heading level={2}>
            {t('step_marker', { step: 2 })} {tStepAdd('heading')}
          </Heading>
        </SummaryGridHeading>

        <SummaryGridMain className="flex flex-col gap-4">
          <IncidentSummaryFormItem
            title={tStepAdd('form.add_map_heading')}
            value={getLocationDisplayName(
              formState,
              tStepAdd('map.pinned_location')
            )}
          >
            <LocationMap
              className="signalen-map-img"
              data-lat={formState.coordinates && formState.coordinates[0]}
              data-lon={formState.coordinates && formState.coordinates[1]}
              aria-label={
                coordinates
                  ? t('map_coords', {
                      coords: t('coords', {
                        latitudeDegree: numberFormat.format(
                          coordinates.latitudeDegree
                        ),
                        latitudeMinute: numberFormat.format(
                          coordinates.latitudeMinute
                        ),
                        latitudeSecond: numberFormat.format(
                          coordinates.latitudeSecond
                        ),
                        longitudeDegree: numberFormat.format(
                          coordinates.longitudeDegree
                        ),
                        longitudeMinute: numberFormat.format(
                          coordinates.longitudeMinute
                        ),
                        longitudeSecond: numberFormat.format(
                          coordinates.longitudeSecond
                        ),
                        latitudeDescription: coordinates.north
                          ? t('north')
                          : coordinates.south
                            ? t('south')
                            : '',
                        longitudeDescription: coordinates.east
                          ? t('east')
                          : coordinates.west
                            ? t('west')
                            : '',
                        degreeSuffix:
                          // @ts-ignore
                          unitDisplay === 'short'
                            ? t('degree_short')
                            : t('degree_long'),
                        minuteSuffix:
                          // @ts-ignore
                          unitDisplay === 'short'
                            ? t('minute_short')
                            : t('minute_long'),
                        secondSuffix:
                          // @ts-ignore
                          unitDisplay === 'short'
                            ? t('second_short')
                            : t('second_long'),
                      }),
                    })
                  : undefined
              }
            />
          </IncidentSummaryFormItem>

          {formState.extra_properties.map((answer) => {
            return (
              <IncidentSummaryFormItem
                title={answer.label}
                key={answer.id}
                value={
                  typeof answer.answer === 'string' ? (
                    answer.answer
                  ) : Array.isArray(answer.answer) ? (
                    <ParagraphOrList
                      entries={answer.answer
                        .filter(
                          (singleAnswer) =>
                            singleAnswer !== false && singleAnswer !== 'empty'
                        )
                        .map((singleAnswer, index) => [
                          singleAnswer.id || index,
                          singleAnswer.label,
                        ])}
                    />
                  ) : (
                    answer.answer.label
                  )
                }
              />
            )
          })}
        </SummaryGridMain>

        <SummaryGridLink>
          <NextLinkWrapper href={stepToPath[FormStep.STEP_2_ADD]}>
            {t('edit_step_add')}
          </NextLinkWrapper>
        </SummaryGridLink>
      </SummaryGrid>

      <Divider />

      <SummaryGrid>
        <SummaryGridHeading>
          <Heading level={2}>
            {t('step_marker', { step: 3 })} {tStepContact('heading')}
          </Heading>
        </SummaryGridHeading>
        <SummaryGridMain className="flex flex-col gap-4">
          {!formState.phone &&
          !formState.email &&
          !formState.sharing_allowed ? (
            <Paragraph>{tStepContact('form.no_contact_details')}</Paragraph>
          ) : (
            <>
              {formState.phone && (
                <IncidentSummaryFormItem
                  title={tStepContact('form.describe_phone_input_heading')}
                  value={formState.phone}
                />
              )}
              {formState.email && (
                <IncidentSummaryFormItem
                  title={tStepContact('form.describe_mail_input_heading')}
                  value={formState.email}
                />
              )}
              {formState.sharing_allowed && (
                <IncidentSummaryFormItem
                  title={tStepContact('form.sharing_heading_short')}
                  value={tStepContact(
                    'form.describe_checkbox_input_description',
                    { organization: config?.base.municipality_display_name }
                  )}
                />
              )}
            </>
          )}
        </SummaryGridMain>

        <SummaryGridLink>
          <NextLinkWrapper href={stepToPath[FormStep.STEP_3_CONTACT]}>
            {t('edit_step_contact')}
          </NextLinkWrapper>
        </SummaryGridLink>
      </SummaryGrid>

      <SubmitAlert errors={errors} loading={loading} />

      <IncidentFormFooter
        handleSignalSubmit={handleSignalSubmit}
        ariaDescribedById={
          loading || errors ? 'submit-described-by' : undefined
        }
        loading={loading}
      />
    </div>
  )
}

export const IncidentSummaryFormItem = ({
  title,
  value = '',
  children,
}: {
  title: string
  value: ReactNode | null | undefined
  children?: ReactNode
}) => {
  return (
    <div className="flex flex-col gap-1">
      {title !== '' && <Heading level={3}>{title}</Heading>}
      {children && <div className="mt-2">{children}</div>}
      {value !== '' && <Paragraph>{value}</Paragraph>}
    </div>
  )
}

const IncidentSummaryFormAttachments = ({
  title,
  attachments = [],
}: {
  title: string
  attachments: File[]
}) => {
  return (
    <div className="flex flex-col gap-2">
      {title !== '' && <Heading level={3}>{title}</Heading>}
      <div className="flex gap-4 flex-wrap">
        {attachments.map((image, index) => (
          <PreviewFile file={image} key={index} />
        ))}
      </div>
    </div>
  )
}

export { IncidentSummaryForm }
