import {
  AttributionControl,
  type AttributionControlProps,
} from 'react-map-gl/maplibre'

const MapAttribution = ({
  customAttribution,
  position = 'bottom-right',
}: Pick<AttributionControlProps, 'customAttribution' | 'position'>) => {
  return (
    <AttributionControl
      key={String(customAttribution)}
      customAttribution={customAttribution}
      position={position}
    />
  )
}

export { MapAttribution }
