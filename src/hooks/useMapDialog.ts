import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  type MouseEvent,
} from 'react'
import {
  MapLayerMouseEvent,
  MapRef,
  MarkerEvent,
  useMap,
  ViewState,
} from 'react-map-gl/maplibre'
import { useFormatter, useTranslations } from 'next-intl'
import { Address, PublicQuestion } from '@/types/form'
import { debounce, uniqBy } from '@/lib/utils/utils'
import { useFormStore } from '@/store/form_store'
import { FeatureCollection } from 'geojson'
import { getNearestAddressByCoordinate } from '@/services/location/address'
import {
  formatAddressToSignalenInput,
  getAerialPhotoMapStyle,
  getMapStyleUrl,
  processFeature,
} from '@/lib/utils/map'
import { useFormContext } from 'react-hook-form'
import {
  getFirstFeatureOrCurrentAddress,
  getNewSelectedAddress,
} from '@/lib/utils/address'
import { useDarkMode } from '@/hooks/useDarkMode'
import { useWindowSize } from 'usehooks-ts'
import { useConfig } from '@/contexts/ConfigContext'
import { generateFeatureId } from '@/lib/utils/features'
import { ExtendedFeature } from '@/types/map'
import { setCurrentLocation } from '@/lib/utils/LocationUtils'
import {
  isCoordinateOutsideRestrictedArea,
  isPointOutsideRestrictedArea,
  outOfBoundsFillStyleObject,
  outOfBoundsLineStyleObject,
} from '@/lib/utils/restrictedAreaUtils'

function useMapDialog(
  onMapReady: ((map: MapRef) => void) | undefined,
  field?: PublicQuestion | undefined,
  features?: FeatureCollection | null | undefined,
  isAssetSelect?: boolean | undefined,
  searchPosition?: [number, number] | null
) {
  const { dialogMap } = useMap()
  const config = useConfig()
  const { formState, updateForm } = useFormStore()
  const { setValue } = useFormContext()
  const { isDarkMode } = useDarkMode()
  const { width = 0 } = useWindowSize()
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [marker, setMarker] = useState<[number, number] | []>([])
  const [isMapSelected, setIsMapSelected] = useState<boolean | null>(null)
  const [mapFeatures, setMapFeatures] = useState<FeatureCollection | null>()
  const [focusedItemId, setFocusedItemId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [openLegend, setOpenLegend] = useState<boolean>(false)
  const [isAerialPhoto, setIsAerialPhoto] = useState(false)

  const t = useTranslations('describe_add.map')
  const format = useFormatter()

  const closeAlertDialogOnBackdropClick = (
    event: MouseEvent<HTMLDialogElement>
  ) => {
    if (event.target === event.currentTarget) {
      event.currentTarget.close()
    }
  }

  const getInitialZoomLevel = () => {
    if (searchPosition) return 14

    // Check if there is either an address selecter or point on the map.
    if (
      formState.address ||
      (formState.coordinates[0] !== 0 && formState.coordinates[1] !== 0)
    ) {
      return config.base.map.minimal_zoom || 17
    }

    return config.base.map.default_zoom || 12
  }

  const [viewState, setViewState] = useState<ViewState>({
    latitude:
      searchPosition?.[0] ??
      (formState.coordinates[0] || config.base.map.center[0]),
    longitude:
      searchPosition?.[1] ??
      (formState.coordinates[1] || config.base.map.center[1]),
    zoom: getInitialZoomLevel(),
    bearing: 0,
    padding: {
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
    pitch: 0,
  })

  // Change marker position on formState.coordinates change
  useEffect(() => {
    setMarker([formState.coordinates[0], formState.coordinates[1]])
  }, [formState.coordinates])

  // Set dialog map in parent component
  useEffect(() => {
    if (dialogMap && onMapReady) {
      onMapReady(dialogMap)
    }
  }, [dialogMap, onMapReady])

  // Set new map features with ID
  useEffect(() => {
    if (features && field) {
      const featuresWithId = features.features
        .map((feature) => {
          const preprocessFeature = processFeature(
            field.meta.featureTypes,
            feature.properties
          )

          if (!preprocessFeature) {
            return null
          }

          return {
            ...feature,
            // @ts-ignore
            id: preprocessFeature.id,
            description: preprocessFeature.description,
            label: preprocessFeature.label,
            internal_id: generateFeatureId(feature),
            properties: {
              ...feature.properties,
              iconUrl: preprocessFeature.iconUrl,
            },
          }
        })
        .filter(Boolean)

      // @ts-ignore
      setMapFeatures({ ...features, features: featuresWithId })
    }
  }, [features, field])

  // Navigation to an outside search result does not select a location.
  const updatePosition = useCallback(
    (lat: number, lng: number, selectPosition = true) => {
      if (dialogMap) {
        dialogMap.flyTo({
          center: [lng, lat],
          zoom: selectPosition
            ? Math.max(config.base.map.minimal_zoom || 17, dialogMap.getZoom())
            : 14,
        })
      }

      setMarker(selectPosition ? [lat, lng] : [])
    },
    [dialogMap, config.base.map.minimal_zoom]
  )

  useEffect(() => {
    const keyDownHandler = async (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        const coordinates = dialogMap?.getCenter()
        if (coordinates) {
          updatePosition(coordinates.lat, coordinates.lng)
          setIsMapSelected(true)
          const address = await getNewSelectedAddress(
            coordinates.lat,
            coordinates.lng,
            config
          )

          updateForm({
            ...useFormStore.getState().formState,
            address,
          })
        }
      }
    }
    const canvas = dialogMap?.getCanvas()
    const debouncedHandler = debounce(keyDownHandler, 500)
    const eventHandler = (event: Event) => {
      if (event instanceof KeyboardEvent) debouncedHandler(event)
    }

    canvas?.addEventListener('keydown', eventHandler)

    return () => {
      canvas?.removeEventListener('keydown', eventHandler)
      debouncedHandler.cancel()
    }
  }, [dialogMap, config, updateForm, updatePosition])

  const objectDisplayName = useMemo(
    () => ({
      singular: field?.meta.language.objectTypeSingular || t('object'),
      plural: field?.meta.language.objectTypePlural || t('objects'),
    }),
    [field?.meta.language, t]
  )

  // memoize list of features to show in left sidebar
  const featureList = useMemo(() => {
    if (dialogMap) {
      const mapFeaturesToShow = mapFeatures ? mapFeatures.features : []

      const features =
        dialogMap?.getZoom() >= config.base.map.minimal_zoom
          ? mapFeaturesToShow
          : []

      return uniqBy([...features, ...formState.selectedFeatures], 'internal_id')
    }

    return []
  }, [dialogMap, formState, mapFeatures, config.base.map.minimal_zoom])

  // Handle click on feature marker, set selectedFeatures and show error if maxNumberOfAssets is reached
  const handleFeatureMarkerClick = async (
    event: MarkerEvent,
    feature: ExtendedFeature
  ) => {
    // @ts-ignore
    event.originalEvent?.stopPropagation()
    // @ts-ignore
    const featureId = feature.internal_id as number
    const maxNumberOfAssets = field?.meta.maxNumberOfAssets || 1

    if (dialogMap && featureId) {
      const newSelectedFeatureArray = Array.from(
        formState.selectedFeatures ? formState.selectedFeatures : []
      )

      const index = newSelectedFeatureArray.findIndex(
        (feature: ExtendedFeature) => feature.internal_id === featureId
      )

      if (index !== -1) {
        newSelectedFeatureArray.splice(index, 1) // Remove the feature at the found index
      } else {
        if (newSelectedFeatureArray.length >= maxNumberOfAssets) {
          setError(t('max_number_of_assets_error', { max: maxNumberOfAssets }))
          dialogRef.current?.showModal()

          return
        }

        newSelectedFeatureArray.push(feature)
      }

      const address = await getFirstFeatureOrCurrentAddress(
        // @ts-ignore
        feature.geometry.coordinates[1],
        // @ts-ignore
        feature.geometry.coordinates[0],
        newSelectedFeatureArray,
        config,
        formState
      )

      updateForm({
        ...formState,
        selectedFeatures: newSelectedFeatureArray,
        address: address,
      })

      setIsMapSelected(false)
      setMarker([
        // @ts-ignore
        feature.geometry.coordinates[1],
        // @ts-ignore
        feature.geometry.coordinates[0],
      ])
    }
  }

  const assetSelectFeatureLabel =
    isAssetSelect && field ? field.meta.language.title || field.meta.label : ''

  // Close map dialog, if isAssetSelect is not set only update formStore with new coordinates. Otherwise update field with type isAssetSelect with feature answers
  const closeMapDialog = async () => {
    if (marker.length === 2) updateForm({ ...formState, coordinates: marker })
    if (isAssetSelect && field) {
      const formValues = await Promise.all(
        formState.selectedFeatures.map(async (feature) => {
          const address = await getNearestAddressByCoordinate(
            // @ts-ignore
            feature.geometry.coordinates[1],
            // @ts-ignore
            feature.geometry.coordinates[0],
            config ? config.base.map.find_address_in_distance : 30,
            config?.pdokUrlApi
          )
          return {
            address: {
              ...formatAddressToSignalenInput(
                address ? address.weergavenaam : ''
              ),
            },
            id: feature.id?.toString(),
            coordinates: {
              // @ts-ignore
              lat: feature.geometry.coordinates[1],
              // @ts-ignore
              lng: feature.geometry.coordinates[0],
            },
            // @ts-ignore
            description: feature.description,
            // @ts-ignore
            label: feature.label,
            type: 'Feature',
          }
        })
      )
      setValue(field.key, formValues)
    }
  }

  const outOfBoundsLineStyle = outOfBoundsLineStyleObject(config)
  const outOfBoundsFillStyle = outOfBoundsFillStyleObject(config)

  const validateRestrictedAreaSelection = async (address: Address) => {
    const [lng, lat] = address.coordinates
    return !(await isCoordinateOutsideRestrictedArea(config, lng, lat))
  }

  // Handle click on map, setIsMapSelected to true
  const handleMapClick = async (event: MapLayerMouseEvent) => {
    const { lng, lat } = event.lngLat

    if (
      config.restrictSelectionArea &&
      isPointOutsideRestrictedArea(config, dialogMap, lng, lat)
    ) {
      setError(t('please_choose_a_point_on_a_road'))
      dialogRef.current?.showModal?.()
      return
    }

    updatePosition(lat, lng)
    setIsMapSelected(true)
    const address = await getNewSelectedAddress(lat, lng, config)

    updateForm({
      ...formState,
      address: address,
    })
  }

  const aerialPhotoMapStyle = useMemo(
    () => getAerialPhotoMapStyle(config),
    [config]
  )
  const aerialPhotoEnabled = aerialPhotoMapStyle !== null
  const mapStyle =
    isAerialPhoto && aerialPhotoMapStyle
      ? aerialPhotoMapStyle
      : getMapStyleUrl(config, isDarkMode)

  const locationMarker =
    marker.length === 2 &&
    marker[0] !== 0 &&
    marker[1] !== 0 &&
    (isMapSelected === null || isMapSelected)
      ? marker
      : null
  const address = formState.address
  const selectedAddress =
    address &&
    address.coordinates[0] === marker[1] &&
    address.coordinates[1] === marker[0]
      ? address.weergave_naam
      : null
  const pinStatus = locationMarker
    ? selectedAddress
      ? t('location_status_address', { address: selectedAddress })
      : t('pinned_location')
    : ''
  let locationStatus = pinStatus
  let locationStatusKey = locationMarker?.join(',')

  if (isAssetSelect) {
    const { selectedFeatures } = formState
    if (selectedFeatures.length > 0) {
      const labels = selectedFeatures.map(
        ({ label, description, geometry }) => {
          const name =
            label?.trim() || description?.trim() || objectDisplayName.singular
          if (
            address?.weergave_naam &&
            geometry.type === 'Point' &&
            geometry.coordinates[0] === address.coordinates[0] &&
            geometry.coordinates[1] === address.coordinates[1]
          ) {
            return t('asset_status_at_address', {
              asset: name,
              address: address.weergave_naam,
            })
          }
          return name
        }
      )

      locationStatus = t('selected_assets_status', {
        assets: format.list<string>(labels),
      })
      locationStatusKey = `assets:${selectedFeatures
        .map((feature) => feature.internal_id)
        .join(',')}`
    } else {
      locationStatus = [t('no_assets_selected_status'), pinStatus]
        .filter(Boolean)
        .join(' ')
    }
  }

  const selectCurrentLocation = () => {
    setCurrentLocation(
      config,
      (lat, lng) => {
        updatePosition(lat, lng)
        if (!isAssetSelect) setIsMapSelected(true)
      },
      setError,
      dialogRef,
      t
    )
  }

  return {
    dialogMap,
    dialogRef,
    closeAlertDialogOnBackdropClick,
    config,
    viewState,
    setViewState,
    updatePosition,
    setIsMapSelected,
    locationMarker,
    locationStatus,
    locationStatusKey,
    selectCurrentLocation,
    objectDisplayName,
    featureList,
    assetSelectFeatureLabel,
    focusedItemId,
    setFocusedItemId,
    closeMapDialog,
    handleMapClick,
    mapStyle,
    aerialPhotoEnabled,
    isAerialPhoto,
    setIsAerialPhoto,
    width,
    mapFeatures,
    setMapFeatures,
    error,
    setError,
    handleFeatureMarkerClick,
    openLegend,
    setOpenLegend,
    outOfBoundsLineStyle,
    outOfBoundsFillStyle,
    validateRestrictedAreaSelection,
  }
}

export default useMapDialog
