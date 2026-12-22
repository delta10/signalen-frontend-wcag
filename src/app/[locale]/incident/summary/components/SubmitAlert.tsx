import { useLocale, useTranslations } from 'next-intl'
import React, { useEffect, useRef } from 'react'
import {
  Alert,
  Paragraph,
} from '@utrecht/component-library-react/dist/css-module'
import { Heading, MultilineData } from '@utrecht/component-library-react'
import { ParagraphOrList } from '@/components/ui/ParagraphOrList'

export const SubmitAlert = ({
  errors,
  loading,
}: {
  errors: string[] | null
  loading: boolean
}) => {
  const t = useTranslations('describe_summary')
  const locale = useLocale()
  const alertRef = useRef<HTMLDivElement | null>(null)
  const multilineRef = useRef<HTMLPreElement>(null)

  // Scroll to error message when an error occurs
  useEffect(() => {
    if ((errors || loading) && alertRef.current) {
      alertRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [errors, loading])

  if (loading) {
    return (
      <Alert ref={alertRef} id="submit-described-by">
        <Heading level={3}>{t('submit_alert.loading.heading')}</Heading>
        <MultilineData ref={multilineRef} className="pt-2">
          {t('submit_alert.loading.description')}
        </MultilineData>
      </Alert>
    )
  }

  if (errors) {
    return (
      <Alert ref={alertRef} type="error" role="alert" id="submit-described-by">
        <Heading level={3}>{t('submit_alert.error.heading')}</Heading>
        {errors.length ? (
          <div className="pt-2">
            <ParagraphOrList
              entries={errors.map((message) => [message, message])}
            />
          </div>
        ) : (
          <Paragraph className="pt-2">
            {t('submit_alert.error.description', {
              time: new Intl.DateTimeFormat(locale, {
                hour: 'numeric',
                minute: 'numeric',
              }).format(new Date()),
            })}
          </Paragraph>
        )}
      </Alert>
    )
  }

  return null
}
