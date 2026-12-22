import type { FeatureCollection } from 'geojson'
import type { CoordinateBounds } from '@/lib/utils/map'

/** PDOK Locatieserver suggest: `gemeentenaam` vs `provincienaam` filter. */
export enum PdokAddressSuggestScope {
  Gemeente = 'gemeente',
  Provincie = 'provincie',
}

export const pdokAddressSuggestFields: Record<PdokAddressSuggestScope, string> =
  {
    [PdokAddressSuggestScope.Gemeente]: 'gemeentenaam',
    [PdokAddressSuggestScope.Provincie]: 'provincienaam',
  }

type MapLayerStyleValue =
  | string
  | number
  | boolean
  | null
  | MapLayerStyleValue[]
  | { [key: string]: MapLayerStyleValue }

export type MapLayerConfiguration = {
  id: string
  source: {
    type: 'geojson' | 'vector'
    url?: string
    data?: string | FeatureCollection | { [key: string]: MapLayerStyleValue }
    promoteId?: string
    tolerance?: number
  }
  icons?: Array<{
    id: string
    url: string
    width?: number
    height?: number
  }>
  layers: Array<{
    id: string
    type: 'symbol' | 'circle' | 'line' | 'fill' | 'background'
    sourceLayer?: string
    minzoom?: number
    maxzoom?: number
    filter?: MapLayerStyleValue[]
    layout?: { [key: string]: MapLayerStyleValue }
    paint?: { [key: string]: MapLayerStyleValue }
  }>
}

export type AerialPhotoMapConfiguration = {
  enabled: boolean
  tiles: string[]
  attribution?: string
  glyphs?: string
  tileSize?: number
  minZoom?: number
  maxZoom?: number
}

export type AppConfig = {
  featureFlags?: {
    showStandardTextAdminV1?: boolean
    showStandardTextAdminV2?: boolean
  }
  oidc?: {
    authEndpoint: string
    clientId: string
    realm: string
  }
  mapStyle?: string
  mapStyleDarkMode?: string
  mapAttribution?: string
  aerialPhotoMap?: AerialPhotoMapConfiguration
  maptilerApiKey?: string
  maptilerMap?: string
  maptilerMapDarkMode?: string
  maptilerOutOfBoundsSelectionArea?: string
  maptilerOutOfBoundsLayerId?: string
  restrictSelectionArea: boolean
  pdokUrlApi: string
  frontendUrl: string
  baseUrlApi: string
  base: {
    municipality: string
    /**
     * Theme folder name under /public/assets/organizations/<theme>/theme.css
     * Uses `municipality` when omitted, then `default` if its tokens or CSS are missing.
     */
    theme?: string
    municipality_display_name: string
    /**
     * PDOK suggest: restrict address hits to an explicit municipality or province.
     */
    pdok_address_suggest: {
      scope: PdokAddressSuggestScope
      organization: string
    }
    pdok_hectometer_suggest?: {
      enabled: boolean
      bounds?: CoordinateBounds
      /** Exact road numbers included in addition to the normal N-road filter. */
      roadNumberExceptions?: string[]
      /** Maximum number of suggestions shown to the user. */
      maxResults?: number
    }
    fonts?: {
      /** Optional Google Fonts stylesheet URL to load in the document head. */
      googleStylesheetUrl?: string
    }
    assets_url: string
    supportedLanguages: Array<{
      label: string
      lang: string
      name: string
    }>
    /**
     * One or more class names for the NL Design System theme.
     */
    naam: string
    header: {
      logo: {
        alt: string
        url: string
        width?: number
        height?: number
        dark_mode_url?: string
      }
    }
    contact: {
      tel: string
    }
    map: {
      find_address_in_distance: number
      minimal_zoom: number
      default_zoom: number
      center: number[]
      maxBounds: CoordinateBounds
      layers?: MapLayerConfiguration[]
    }
    links: {
      about: string
      accessibility: string
      help: string
      home: string
      privacy: string
    }
    i18n: {
      [index: string]: {
        describe_report: {
          alert: {
            help_text: string
            footer_help_text?: string
          }
        }
      }
    }
  }
}
