import { notFound } from 'next/navigation'
import React from 'react'
import { getAllAvailableLocales } from '@/lib/utils/locale'
import { Root } from '@/components'
import localFont from 'next/font/local'
import type { PropsWithChildren } from 'react'
import { getServerConfig } from '@/services/config/config'
import { getOrganizationTheme } from '@/services/config/theme'
import { AppConfig } from '@/types/config'
import { ConfigProvider } from '@/contexts/ConfigContext'

const font = localFont({
  src: '../../../public/fonts/open-sans.woff2',
  display: 'swap',
  preload: false,
  variable: '--custom-font',
})

const LocaleLayout = ({
  children,
  config,
  params: { locale },
}: PropsWithChildren<{
  config: AppConfig
  params: { locale: string }
}>) => {
  if (!getAllAvailableLocales().includes(locale)) notFound()
  const theme = getOrganizationTheme(config.base)
  const organizationThemeHref = `/assets/organizations/${theme}/theme.css`
  const googleFontStylesheetUrl = config.base.fonts?.googleStylesheetUrl

  return (
    <Root
      lang={locale}
      className={`${font.variable} organization-theme organization-theme--media-query`}
    >
      <head>
        <link rel="icon" href={config.base.favicon_url || '/favicon.ico'} />
        {googleFontStylesheetUrl ? (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link
              rel="preconnect"
              href="https://fonts.gstatic.com"
              crossOrigin="anonymous"
            />
            <link rel="stylesheet" href={googleFontStylesheetUrl} />
          </>
        ) : null}
        <link rel="stylesheet" href={organizationThemeHref} />
      </head>
      <body>
        <ConfigProvider config={config}>{children}</ConfigProvider>
      </body>
    </Root>
  )
}

export default async function WrappedLocaleLayout(
  props: PropsWithChildren<{
    params: Promise<{ locale: string }>
  }>
) {
  const params = await props.params

  const { locale } = params

  const { children } = props

  const config: AppConfig = await getServerConfig()

  return (
    <LocaleLayout config={config} params={{ locale }}>
      {children}
    </LocaleLayout>
  )
}
