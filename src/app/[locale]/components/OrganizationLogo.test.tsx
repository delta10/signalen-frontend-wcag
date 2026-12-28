import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ConfigProvider } from '@/contexts/ConfigContext'
import type { AppConfig } from '@/types/config'
import { RootMock } from '../../../../__mocks__/RootMock'
import { OrganizationLogo } from './OrganizationLogo'

it.each([
  ['https://example.org/logo.svg', 'https://example.org/logo.svg'],
  ['/branding/logo.svg', '/branding/logo.svg'],
  ['logo.svg', '/assets/logo.svg'],
])('renders the configured logo %s and a separate dark variant', (url, src) => {
  const config = {
    base: {
      municipality_display_name: 'Utrecht',
      links: { home: 'https://example.org/' },
      header: {
        logo: {
          url,
          alt: 'Gemeente Utrecht',
          dark_mode_url: 'https://example.org/dark.png',
        },
      },
    },
  } as AppConfig

  render(
    <RootMock>
      <ConfigProvider config={config}>
        <OrganizationLogo />
      </ConfigProvider>
    </RootMock>
  )

  const link = screen.getByRole('link', { name: /homepage.*Utrecht/ })
  expect(link).toHaveAttribute('href', config.base.links.home)
  expect(screen.getByAltText('Gemeente Utrecht')).toHaveAttribute('src', src)
  expect(
    link.querySelector('source[media="(prefers-color-scheme: dark)"]')
  ).toHaveAttribute('srcset', 'https://example.org/dark.png')
})
