import NextImage from 'next/image'
import { MapPin } from './MapMarker'

export const ReportIcon = ({ url }: { url?: string }) =>
  url ? (
    <NextImage
      unoptimized
      src={url}
      width={32}
      height={32}
      className="size-8 shrink-0 object-contain"
      alt=""
    />
  ) : (
    <MapPin />
  )
