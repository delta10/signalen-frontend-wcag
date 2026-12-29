import { IconMapPinFilled } from '@tabler/icons-react'
import './MapMarker.css'

export const MapPin = () => (
  <IconMapPinFilled className="map-pin shrink-0" size={32} aria-hidden="true" />
)

export const MapMarker = () => (
  <span className="map-marker-icon">
    <MapPin />
  </span>
)
