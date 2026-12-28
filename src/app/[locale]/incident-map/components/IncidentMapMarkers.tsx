import { Supercluster, type ClusterFeature } from '@maplibre/geojson-vt'
import { useTranslations } from 'next-intl'
import { useMemo } from 'react'
import { Marker } from 'react-map-gl/maplibre'
import {
  PublicSignalButton,
  PublicSignalMarkers,
  type PublicSignalMarkersProps,
} from '@/components/ui/PublicSignalMarkers'
import type { PublicSignal } from '@/hooks/usePublicSignals'

type IncidentMapMarkersProps = PublicSignalMarkersProps & {
  zoom: number
  onExpand: (center: [number, number], zoom: number) => void
}

const detailZoom = 18

export const IncidentMapMarkers = ({
  signals,
  zoom,
  onExpand,
  ...props
}: IncidentMapMarkersProps) => {
  const t = useTranslations('incident_map')
  const index = useMemo(() => {
    const index = new Supercluster({ radius: 48, maxZoom: 22 })
    index.load(
      signals.map(({ geometry }, id) => ({
        type: 'Feature',
        id,
        geometry,
        properties: {},
      }))
    )
    return index
  }, [signals])

  const { singles, clusters } = useMemo(() => {
    const singles: PublicSignal[] = []
    const clusters: ClusterFeature[] = []
    // The API already limits the reports to the visible bounds.
    for (const point of index.getClusters([-180, -90, 180, 90], zoom)) {
      if (point.properties?.cluster) clusters.push(point as ClusterFeature)
      else singles.push(signals[Number(point.id)])
    }
    return { singles, clusters }
  }, [index, signals, zoom])

  return (
    <>
      <PublicSignalMarkers signals={singles} {...props} />
      {clusters.map(({ geometry, properties }) => {
        const [longitude, latitude] = geometry.coordinates
        const { cluster_id, point_count } = properties
        const label = t('zoom_to_reports', { count: point_count })
        return (
          <Marker
            key={cluster_id}
            longitude={longitude}
            latitude={latitude}
            onClick={(event) => event.originalEvent.stopPropagation()}
          >
            {zoom >= detailZoom ? (
              // Reports at the same address may never separate, even at maximum zoom.
              <div className="public-signal-group">
                {index.getLeaves(cluster_id, point_count).map(({ id }) => {
                  const signal = signals[Number(id)]
                  return (
                    <PublicSignalButton
                      key={signal.internal_id}
                      signal={signal}
                      {...props}
                    />
                  )
                })}
              </div>
            ) : (
              <button
                type="button"
                className="public-signal-marker public-signal-cluster"
                aria-label={label}
                title={label}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ')
                    event.stopPropagation()
                }}
                onClick={(event) => {
                  event.stopPropagation()
                  onExpand(
                    [longitude, latitude],
                    Math.min(
                      index.getClusterExpansionZoom(cluster_id),
                      detailZoom
                    )
                  )
                }}
              >
                {point_count}
              </button>
            )}
          </Marker>
        )
      })}
    </>
  )
}
