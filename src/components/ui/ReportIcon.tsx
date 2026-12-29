import { MapPin } from './MapMarker'

export const ReportIcon = ({ url }: { url?: string }) => {
  if (!url) return <MapPin />

  // eslint-disable-next-line @next/next/no-img-element -- Category icons are served directly by the API.
  return <img src={url} alt="" className="size-8 shrink-0 object-contain" />
}
