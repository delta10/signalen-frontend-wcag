import { act, renderHook } from '@testing-library/react'
import { type ReactNode } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfigProvider } from '@/contexts/ConfigContext'
import { createFormState, useFormStore } from '@/store/form_store'
import type { AppConfig } from '@/types/config'
import type { ExtendedFeature } from '@/types/map'
import { RootMock } from '../../__mocks__/RootMock'
import config from '../../config.json'
import useMapDialog from './useMapDialog'

vi.mock('react-map-gl/maplibre', () => ({
  useMap: () => ({}),
}))

vi.mock('@/hooks/useDarkMode', () => ({
  useDarkMode: () => ({ isDarkMode: false }),
}))

const firstAsset: ExtendedFeature = {
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [5.1, 52.1] },
  properties: {},
  description: 'Lamp post',
  label: 'Lamp post 123',
  id: 123,
  internal_id: 123,
}

const secondAsset: ExtendedFeature = {
  ...firstAsset,
  geometry: { type: 'Point', coordinates: [5.2, 52.2] },
  label: 'Lamp post 456',
  id: 456,
  internal_id: 456,
}

const address = {
  id: 'address',
  coordinates: [5.1, 52.1],
  weergave_naam: 'Dorpsstraat 10',
  openbare_ruimte: 'Dorpsstraat',
  huisnummer: 10,
  woonplaats: 'Utrecht',
}

const Wrapper = ({ children }: { children: ReactNode }) => {
  const form = useForm()
  return (
    <RootMock>
      <ConfigProvider config={config as unknown as AppConfig}>
        <FormProvider {...form}>{children}</FormProvider>
      </ConfigProvider>
    </RootMock>
  )
}

beforeEach(() => {
  useFormStore.setState({
    formState: createFormState({ coordinates: [52.1, 5.1], address }),
  })
})

describe('map dialog status', () => {
  it('announces the current assets and only uses an address that matches a selected asset', () => {
    const { result } = renderHook(
      () => useMapDialog(undefined, undefined, undefined, true),
      { wrapper: Wrapper }
    )
    const select = (selectedFeatures: ExtendedFeature[]) =>
      act(() => {
        const { formState, updateForm } = useFormStore.getState()
        updateForm({ ...formState, selectedFeatures })
      })

    select([firstAsset, secondAsset])
    expect(result.current.locationStatus).toBe(
      'Selected: Lamp post 123 near Dorpsstraat 10 and Lamp post 456.'
    )

    select([secondAsset])
    expect(result.current.locationStatus).toBe('Selected: Lamp post 456.')

    select([])
    expect(result.current.locationStatus).toBe(
      'No objects selected. Selected location: Dorpsstraat 10.'
    )
  })

  it('still announces the pinned address in the regular location picker', () => {
    const { result } = renderHook(() => useMapDialog(undefined), {
      wrapper: Wrapper,
    })
    expect(result.current.locationStatus).toBe(
      'Selected location: Dorpsstraat 10.'
    )
  })
})
