import { describe, expect, it } from 'vitest'
import darkStyle from '../../../public/assets/signalen-dark.json'
import { getMapStyleUrl } from './map'

describe('getMapStyleUrl', () => {
  it('uses Delta10 in both modes without any provider settings', () => {
    expect(getMapStyleUrl({}, false)).toBe(
      'https://tiles.delta10.cloud/styles/signalen/style.json'
    )
    expect(getMapStyleUrl({}, true)).toBe('/assets/signalen-dark.json')
    expect(darkStyle.sources.signalen.url).toBe(
      'https://tiles.delta10.cloud/styles/signalen.json'
    )
  })

  it('respects custom styles and legacy MapTiler deployments', () => {
    const legacy = {
      maptilerMap: 'https://example.test/day',
      maptilerMapDarkMode: 'https://example.test/night',
      maptilerApiKey: 'key',
    }
    expect(getMapStyleUrl(legacy, true)).toBe(
      'https://example.test/night/style.json?key=key'
    )
    const custom = { ...legacy, mapStyle: '/day.json' }
    expect(getMapStyleUrl(custom, true)).toBe('/day.json')
    expect(
      getMapStyleUrl({ ...custom, mapStyleDarkMode: '/night.json' }, true)
    ).toBe('/night.json')
  })
})
