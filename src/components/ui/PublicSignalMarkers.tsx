import { useTranslations } from 'next-intl'
import { Marker } from 'react-map-gl/maplibre'
import type { PublicSignal } from '@/hooks/usePublicSignals'
import type { ParentCategory } from '@/types/category'
import { ReportIcon } from './ReportIcon'
import './PublicSignals.css'

export type PublicSignalMarkersProps = {
  signals: PublicSignal[]
  categories: ParentCategory[]
  selectedSignalId: string | null
  onSelect: (
    signal: PublicSignal,
    button: HTMLButtonElement,
    focusPopup: boolean
  ) => void
}

const getCategoryIconUrl = (
  signal: PublicSignal,
  categories: ParentCategory[]
) => {
  const { category } = signal.properties
  const parent = categories.find(({ slug }) => slug === category.parent?.slug)

  const iconCategory = parent?.configuration?.show_children_in_filter
    ? parent.sub_categories?.find(({ slug }) => slug === category.slug)
    : parent

  return iconCategory?._links?.['sia:icon']?.href
}

export const PublicSignalButton = ({
  signal,
  categories,
  selectedSignalId,
  onSelect,
}: Omit<PublicSignalMarkersProps, 'signals'> & { signal: PublicSignal }) => {
  const t = useTranslations('describe_add.map')
  const label = t('existing_report_label', {
    category: signal.properties.category.name,
  })

  const isSelected = signal.internal_id === selectedSignalId
  const iconUrl = isSelected
    ? '/assets/images/feature-selected-marker.svg'
    : getCategoryIconUrl(signal, categories)

  return (
    <button
      type="button"
      className="public-signal-marker"
      aria-label={label}
      title={label}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
      }}
      onClick={(event) => {
        event.stopPropagation()
        onSelect(signal, event.currentTarget, event.detail === 0)
      }}
    >
      <ReportIcon url={iconUrl} />
    </button>
  )
}

export const PublicSignalMarkers = ({
  signals,
  ...props
}: PublicSignalMarkersProps) =>
  signals.map((signal) => (
    <Marker
      key={signal.internal_id}
      longitude={signal.geometry.coordinates[0]}
      latitude={signal.geometry.coordinates[1]}
      style={{ zIndex: 0 }}
      onClick={(event) => event.originalEvent.stopPropagation()}
    >
      <PublicSignalButton signal={signal} {...props} />
    </Marker>
  ))
