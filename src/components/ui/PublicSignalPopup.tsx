import { useTranslations } from 'next-intl'
import { Popup } from 'react-map-gl/maplibre'
import type { PublicSignal } from '@/hooks/usePublicSignals'
import type { Address } from '@/types/form'
import { PublicSignalDetails } from './PublicSignalDetails'

type PublicSignalPopupProps = {
  signal: PublicSignal
  address?: Address | null
  onClose: () => void
  closeOnClick?: boolean
  focusAfterOpen?: boolean
}

export const PublicSignalPopup = ({
  signal,
  address,
  onClose,
  closeOnClick = true,
  focusAfterOpen = true,
}: PublicSignalPopupProps) => {
  const t = useTranslations('describe_add.map')
  const [longitude, latitude] = signal.geometry.coordinates

  return (
    <Popup
      longitude={longitude}
      latitude={latitude}
      offset={24}
      maxWidth="280px"
      closeButton={false}
      closeOnClick={closeOnClick}
      focusAfterOpen={focusAfterOpen}
      onClose={onClose}
      className="public-signal-popup"
    >
      <div
        role="dialog"
        aria-label={t('existing_report_label', {
          category: signal.properties.category.name,
        })}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (['Enter', ' ', 'Escape'].includes(event.key))
            event.stopPropagation()
          if (event.key === 'Escape') onClose()
        }}
      >
        <PublicSignalDetails
          feature={signal}
          address={address}
          onClose={onClose}
          compact
        />
      </div>
    </Popup>
  )
}
