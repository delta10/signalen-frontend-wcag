import React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { NextIntlClientProvider } from 'next-intl'
import { ConfigProvider } from '@/contexts/ConfigContext'
import type { AppConfig } from '@/types/config'
import { useMediaQuery } from 'usehooks-ts'
import messages from '../../../../../translations/nl.json'
import { IncidentMapContent } from './IncidentMapContent'

const { map, api, getAddress } = vi.hoisted(() => ({
  map: {
    getBounds: () => ({
      getWest: () => 4.83,
      getSouth: () => 51.51,
      getEast: () => 4.85,
      getNorth: () => 51.53,
    }),
    on: vi.fn(),
    off: vi.fn(),
    flyTo: vi.fn(),
    getCanvas: () => document.querySelector('canvas'),
  },
  api: {
    v1PublicSignalsGeographyRetrieve: vi.fn(),
    v1PublicTermsCategoriesList: vi.fn(),
  },
  getAddress: vi.fn(),
}))

vi.mock('@/services/client/api-client', () => ({
  createSignalsClient: () => ({ v1: api }),
}))
vi.mock('react-map-gl/maplibre', () => ({
  useMap: () => ({ dialogMap: map }),
  Marker: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  Popup: ({
    children,
    focusAfterOpen,
  }: {
    children: React.ReactNode
    focusAfterOpen: boolean
  }) => {
    const container = React.useRef<HTMLDivElement>(null)
    React.useEffect(() => {
      if (focusAfterOpen) container.current?.querySelector('button')?.focus()
    }, [focusAfterOpen])
    return <div ref={container}>{children}</div>
  },
}))
vi.mock('@/components/ui/Map', () => ({
  Map: ({
    children,
    onClick,
    onMove,
  }: {
    children: React.ReactNode
    onClick: (event: { lngLat: { lat: number; lng: number } }) => void
    onMove: (event: { viewState: { zoom: number } }) => void
  }) => {
    map.flyTo.mockImplementation(({ zoom }) => {
      if (zoom !== undefined) onMove({ viewState: { zoom } })
    })
    return (
      <div
        data-testid="incident-map"
        onClick={() => onClick({ lngLat: { lat: 51.51, lng: 4.83 } })}
      >
        <canvas tabIndex={0} />
        {children}
      </div>
    )
  },
}))
vi.mock('@/components/ui/MapAttribution', () => ({
  MapAttribution: () => null,
}))
vi.mock('@/components/ui/AddressCombobox', () => ({
  AddressCombobox: () => null,
}))
vi.mock('@/hooks/useDarkMode', () => ({
  useDarkMode: () => ({ isDarkMode: false }),
}))
vi.mock('usehooks-ts', () => ({
  useIsClient: () => true,
  useMediaQuery: vi.fn(() => false),
  useWindowSize: () => ({ width: 1024 }),
}))
vi.mock('@/lib/utils/address', () => ({ getNewSelectedAddress: getAddress }))
vi.mock('@/lib/utils/map', () => ({ getMapStyleUrl: () => '/style.json' }))
vi.mock('@/routing/navigation', () => ({
  stepToPath: { 1: '/incident' },
  Link: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...props} />
  ),
}))
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    width,
    height,
    className,
  }: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
    />
  ),
}))

const response = <T,>(value: T) =>
  Object.assign(Promise.resolve(value), { cancel: vi.fn() })
const category = (
  name: string,
  slug: string,
  sub: string,
  showChildren: boolean
) => ({
  name,
  slug,
  is_public_accessible: true,
  configuration: { show_children_in_filter: showChildren },
  _links: { 'sia:icon': { href: `/${slug}.svg` } },
  sub_categories: [{ name: sub, slug: sub }],
})
const report = (
  name: string,
  slug: string,
  parent: string,
  longitude = 4.838730985
) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [longitude, 51.517607625] },
  properties: {
    category: { name, slug, parent: { slug: parent } },
    created_at: '2026-10-20T12:09:16.491757+00:00',
  },
})

const config = {
  baseUrlApi: 'https://example.test',
  base: {
    map: {
      center: [51.51, 4.83],
      default_zoom: 12,
      maxBounds: [
        [4, 51],
        [6, 53],
      ],
    },
  },
} as AppConfig

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(useMediaQuery).mockReturnValue(false)
  api.v1PublicSignalsGeographyRetrieve.mockReturnValue(
    response({
      features: [
        report('Openbare verlichting', 'verlichting', 'wegen'),
        report('Afval op straat', 'zwerfafval', 'afval', 4.849),
      ],
    })
  )
  api.v1PublicTermsCategoriesList.mockReturnValue(
    response({
      results: [
        category('Wegen', 'wegen', 'verlichting', true),
        category('Afval', 'afval', 'zwerfafval', false),
        {
          ...category('Intern', 'intern', 'intern', false),
          is_public_accessible: false,
        },
      ],
    })
  )
  getAddress.mockResolvedValue({ weergave_naam: 'Hectometerpaal N639-11.9' })
})

afterEach(() => vi.unstubAllGlobals())

const renderMap = () =>
  render(
    <NextIntlClientProvider locale="nl" messages={messages}>
      <ConfigProvider config={config}>
        <IncidentMapContent />
      </ConfigProvider>
    </NextIntlClientProvider>
  )

it('recounts clusters after filtering and exposes co-located reports separately when zoomed in', async () => {
  api.v1PublicSignalsGeographyRetrieve.mockReturnValue(
    response({
      features: [
        report('Openbare verlichting', 'verlichting', 'wegen'),
        report('Afval op straat', 'zwerfafval', 'afval'),
        report('Lamp kapot', 'verlichting', 'wegen', 4.839),
      ],
    })
  )
  renderMap()
  expect(
    await screen.findByRole('button', { name: 'Inzoomen op 3 meldingen' })
  ).toHaveTextContent('3')
  fireEvent.click(screen.getByRole('checkbox', { name: 'Wegen' }))
  expect(
    screen.getByRole('button', { name: 'Inzoomen op 2 meldingen' })
  ).toBeVisible()
  fireEvent.click(screen.getByRole('checkbox', { name: 'Wegen' }))
  fireEvent.click(
    screen.getByRole('button', { name: 'Inzoomen op 3 meldingen' })
  )
  expect(map.flyTo).toHaveBeenCalledTimes(1)
  expect(map.flyTo.mock.calls[0][0].zoom).toBeGreaterThan(12)
  expect(map.getCanvas()).toHaveFocus()
  expect(getAddress).not.toHaveBeenCalled()

  fireEvent.click(
    screen.getByRole('button', { name: 'Inzoomen op 2 meldingen' })
  )
  expect(map.flyTo).toHaveBeenLastCalledWith({
    center: [expect.closeTo(4.83873), expect.closeTo(51.51761)],
    zoom: 18,
  })
  expect(screen.queryByRole('button', { name: /Inzoomen op/ })).toBeNull()
  expect(
    screen.getAllByRole('button', { name: /Bestaande melding/ })
  ).toHaveLength(3)
  fireEvent.click(
    screen.getByRole('button', { name: 'Bestaande melding: Afval op straat' })
  )
  expect(await screen.findByText('Hectometerpaal N639-11.9')).toBeVisible()
})

it('keeps category filters on the incident map while using the shared reports and markers', async () => {
  renderMap()
  await screen.findByRole('button', {
    name: 'Bestaande melding: Openbare verlichting',
  })
  expect(
    await screen.findByRole('button', {
      name: 'Bestaande melding: Afval op straat',
    })
  ).toBeInTheDocument()
  expect(
    screen.queryByRole('checkbox', { name: 'Intern' })
  ).not.toBeInTheDocument()
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Wegen' }))
  expect(
    screen.queryByRole('button', { name: 'Bestaande melding: Afval op straat' })
  ).not.toBeInTheDocument()
  expect(
    screen.getByRole('button', {
      name: 'Bestaande melding: Openbare verlichting',
    })
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('checkbox', { name: 'Wegen' }))
  expect(
    screen.getByRole('button', { name: 'Bestaande melding: Afval op straat' })
  ).toBeInTheDocument()
  expect(api.v1PublicSignalsGeographyRetrieve).toHaveBeenCalledTimes(1)
  expect(api.v1PublicSignalsGeographyRetrieve).toHaveBeenCalledWith(
    '4.83,51.51,4.85,51.53'
  )
})

it.each(['Sluit', 'Escape'])(
  'focuses the report popup on keyboard activation and returns to the marker with %s',
  async (dismiss) => {
    renderMap()
    const marker = await screen.findByRole('button', {
      name: 'Bestaande melding: Openbare verlichting',
    })
    marker.focus()
    fireEvent.click(marker, { detail: 0 })

    const popup = within(screen.getByTestId('incident-map')).getByRole(
      'dialog',
      { name: 'Bestaande melding: Openbare verlichting' }
    )
    const close = within(popup).getByRole('button', { name: 'Sluit' })
    expect(close).toHaveFocus()
    expect(screen.getByRole('checkbox', { name: 'Wegen' })).toBeInTheDocument()
    expect(
      await within(popup).findByText('Hectometerpaal N639-11.9')
    ).toBeVisible()
    expect(within(popup).getByText('20 oktober 2026')).toBeVisible()
    expect(getAddress).toHaveBeenCalledWith(51.517607625, 4.838730985, config)
    expect(marker.querySelector('img')).toHaveAttribute(
      'src',
      '/assets/images/feature-selected-marker.svg'
    )

    if (dismiss === 'Escape') fireEvent.keyDown(close, { key: 'Escape' })
    else fireEvent.click(close)

    expect(popup).not.toBeInTheDocument()
    expect(marker).toHaveFocus()
  }
)

it('preserves pointer focus and ignores a late address after a different report is selected', async () => {
  const firstAddress = Promise.withResolvers<{ weergave_naam: string }>()
  getAddress.mockReturnValueOnce(firstAddress.promise)
  renderMap()
  const firstMarker = await screen.findByRole('button', {
    name: 'Bestaande melding: Openbare verlichting',
  })
  fireEvent.click(firstMarker, { detail: 1 })
  const secondMarker = screen.getByRole('button', {
    name: 'Bestaande melding: Afval op straat',
  })
  secondMarker.focus()
  fireEvent.click(secondMarker, { detail: 1 })

  const popup = screen.getByRole('dialog', {
    name: 'Bestaande melding: Afval op straat',
  })
  expect(
    await within(popup).findByText('Hectometerpaal N639-11.9')
  ).toBeVisible()
  expect(secondMarker).toHaveFocus()
  await act(async () => firstAddress.resolve({ weergave_naam: 'Oud adres' }))
  expect(within(popup).queryByText('Oud adres')).not.toBeInTheDocument()

  const filter = screen.getByRole('checkbox', { name: 'Wegen' })
  filter.focus()
  fireEvent.click(screen.getByTestId('incident-map'))
  expect(popup).not.toBeInTheDocument()
  expect(filter).toHaveFocus()
})

it('opens the report popup on mobile and keeps the filters available', async () => {
  vi.mocked(useMediaQuery).mockReturnValue(true)
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  renderMap()
  const marker = await screen.findByTitle(
    'Bestaande melding: Openbare verlichting'
  )
  expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()
  fireEvent.click(marker, { detail: 1 })

  const popup = await within(screen.getByTestId('incident-map')).findByRole(
    'dialog',
    { name: 'Bestaande melding: Openbare verlichting' }
  )
  const close = within(popup).getByRole('button', { name: 'Sluit' })
  expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull()
  expect(
    await within(popup).findByText('Hectometerpaal N639-11.9')
  ).toBeVisible()
  expect(close).toHaveFocus()

  fireEvent.click(close)
  expect(popup).not.toBeInTheDocument()
  expect(marker).toHaveFocus()

  fireEvent.click(screen.getByRole('button', { name: 'Toon Filters' }))
  const filters = await screen.findByRole('dialog', { name: 'Filters' })
  const toggle = within(filters).getByRole('button', { name: 'Filters' })
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(within(filters).getByRole('checkbox', { name: 'Wegen' })).toBeVisible()
})

it('shows a report loading error on the incident map without a location-picker instruction', async () => {
  api.v1PublicSignalsGeographyRetrieve.mockReturnValue(
    Object.assign(Promise.reject(new Error('unavailable')), { cancel: vi.fn() })
  )
  renderMap()
  expect(await screen.findByRole('status')).toHaveTextContent(
    'De meldingen konden niet worden geladen.'
  )
  expect(screen.getByRole('status')).not.toHaveTextContent(
    'U kunt wel een locatie kiezen.'
  )
})
