import type { Feature } from 'geojson'
import { useLocale, useTranslations } from 'next-intl'
import { IconX } from '@tabler/icons-react'
import type { Address } from '@/types/form'
import './PublicSignals.css'

type PublicSignalDetailsProps = {
  feature?: Feature
  address?: Address | null
  onClose: () => void
  compact?: boolean
}

export const PublicSignalDetails = ({
  feature,
  address,
  onClose,
  compact = false,
}: PublicSignalDetailsProps) => {
  const t = useTranslations('incident_map')
  const tGeneral = useTranslations('general.button')
  const locale = useLocale()
  const createdAt = feature?.properties?.created_at
  const date = createdAt ? new Date(createdAt) : null
  const valueClass = compact ? 'font-bold' : 'text-xl font-bold'
  const sectionGap = compact ? 'mt-2' : 'mt-4'

  return (
    <div className="relative">
      <dl>
        <dt className="pe-10">{t('report')}</dt>
        <dd className={`${valueClass} pe-10`}>
          {feature?.properties?.category?.name}
        </dd>
        {date && Number.isFinite(date.getTime()) && (
          <>
            <dt className={sectionGap}>{t('report_date')}</dt>
            <dd className={compact ? undefined : valueClass}>
              <time dateTime={createdAt}>
                {new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(
                  date
                )}
              </time>
            </dd>
          </>
        )}
        {address && (
          <>
            <dt className={sectionGap}>{t('address_nearby')}</dt>
            <dd className={valueClass}>{address.weergave_naam}</dd>
          </>
        )}
      </dl>
      <button
        type="button"
        className="public-signal-close"
        aria-label={tGeneral('close')}
        onClick={onClose}
      >
        <IconX size={20} aria-hidden="true" />
      </button>
    </div>
  )
}
