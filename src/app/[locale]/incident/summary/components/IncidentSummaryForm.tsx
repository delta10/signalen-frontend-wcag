'use client'

import { IncidentFormFooter } from '@/app/[locale]/incident/components/IncidentFormFooter'
import { useLocale, useTranslations } from 'next-intl'
import { Divider } from '@/components/ui/Divider'
import { ReactNode, useEffect, useMemo, useState } from 'react'
import { useStaff } from '@/app/[locale]/incident/components/StaffContext'
import { stepToPath, usePathname, useRouter } from '@/routing/navigation'
import { createSignalsClient } from '@/services/client/api-client'
import { postAttachments } from '@/services/attachment/attachments'
import {
  _NestedLocationModel,
  PrivateSignalAttachment,
  PrivateSignalSerializerList,
  PublicSignalCreate,
} from '@/services/client'
import { useFormStore } from '@/store/form_store'
import { Paragraph, Heading } from '@/components/index'
import PreviewFile from '@/components/ui/upload/PreviewFile'
import { SubmitAlert, getSubmissionErrors } from './SubmitAlert'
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
    const api = session?.api ?? createSignalsClient(config.baseUrlApi).v1

    const getSubCategoryUrl = (mainCategory: string, subCategory: string) =>
      new URL(
        `signals/v1/public/terms/categories/${mainCategory}/sub_categories/${subCategory}`,
        config.baseUrlApi
      ).toString()

    try {
      if (staff?.userId !== session?.userId) throw new Error('Session changed')
      // The generated create types also require read-only response fields.
      const body = {
        text: formState.description,
        location: {
          geometrie: {
            type: _NestedLocationModel.type.POINT,
            coordinates: [formState.coordinates[1], formState.coordinates[0]],
          },
          address: formState.address,
        },
        category: {
          sub_category: getSubCategoryUrl(
            formState.main_category,
            formState.sub_category
          ),
        },
        reporter: {
          email: formState.email,
          phone: formState.phone,
          sharing_allowed: formState.sharing_allowed,
          allows_contact: false,
        },
        incident_date_start: new Date().toISOString(),
        extra_properties: formState.extra_properties,
      } as unknown as PublicSignalCreate
      const res =
        staff && session
          ? await api.v1PrivateSignalsCreate({
              ...body,
              source: staff.source,
              priority: { priority: staff.priority },
              type: { code: staff.type },
            } as PrivateSignalSerializerList)
          : await api.v1PublicSignalsCreate(body)

      // Set SIG number
      updateForm({
        ...formState,
        sig_number: res.id_display,
        last_completed_step: Math.max(formState.last_completed_step, step),
      })

      try {
        await Promise.all(
          files.map((file) => {
            if (session) {
              return api.v1PrivateSignalsAttachmentsCreate(String(res.id), {
                file,
              } as unknown as PrivateSignalAttachment)
            }
            if (!res.signal_id) throw new Error('Missing public signal ID')
            const formData = new FormData()
            formData.append('signal_id', res.signal_id)
            formData.append('file', file)
            return postAttachments(config.baseUrlApi, res.signal_id, formData)
          })
        )
      } catch {
        // The report was created. Retrying it would create a duplicate.
        console.error('One of the attachments failed while uploading')
      }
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
