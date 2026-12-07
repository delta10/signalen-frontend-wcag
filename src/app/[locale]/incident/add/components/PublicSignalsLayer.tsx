import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useMap } from 'react-map-gl/maplibre'
import { usePublicSignals } from '@/hooks/usePublicSignals'
import { PublicSignalMarkers } from '@/components/ui/PublicSignalMarkers'
import { PublicSignalPopup } from '@/components/ui/PublicSignalPopup'
import { useFormStore } from '@/store/form_store'

export const PublicSignalsLayer = () => {
  const { current: map } = useMap()
  const mainCategory = useFormStore((state) => state.formState.main_category)
  const subCategory = useFormStore((state) => state.formState.sub_category)
  const { signals, categories, loadError } = usePublicSignals(map, {
    mainCategory,
    subCategory,
  })
  const t = useTranslations('describe_add.map')
  const [selectedSignalId, setSelectedSignalId] = useState<string | null>(null)
  const selectedButton = useRef<HTMLButtonElement | null>(null)
  const selectedSignal = signals.find(
    (signal) => signal.internal_id === selectedSignalId
  )

  const closeDetails = () => {
    setSelectedSignalId(null)
    selectedButton.current?.focus()
  }

  return (
    <>
      {loadError && (
        <div className="public-signals-status" role="status">
          {t('existing_reports_unavailable')}
        </div>
      )}
      <PublicSignalMarkers
        signals={signals}
        categories={categories}
        selectedSignalId={selectedSignalId}
        onSelect={(signal, button) => {
          selectedButton.current = button
          setSelectedSignalId(signal.internal_id)
        }}
      />
      {selectedSignal && (
        <PublicSignalPopup signal={selectedSignal} onClose={closeDetails} />
      )}
    </>
  )
}
