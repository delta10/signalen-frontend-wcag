'use client'

import { LanguageSwitch } from '@/app/[locale]/components/LanguageSwitch'
import { Link, PageHeader } from '@/components/index'
import { useConfig } from '@/contexts/ConfigContext'
import { useDarkMode } from '@/hooks/useDarkMode'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import type { PropsWithChildren } from 'react'

const Header = ({
  children,
  className,
}: PropsWithChildren<{ className?: string }>) => {
  const config = useConfig()
  const { isDarkMode } = useDarkMode()
  const t = useTranslations('current_organisation')

  const homepageHref = config?.base.links.home
  const logo =
    isDarkMode && config?.base.header.logo.dark_mode_url
      ? config?.base.header.logo.dark_mode_url
      : config?.base.header.logo.url

  const logoAltText = config?.base.header.logo.alt
    ? config.base.header.logo.alt
    : t('default_logo_label', {
        organization: config?.base.municipality_display_name,
      })

  const logoElement = logo ? (
    <span className="inline-flex max-h-[80px] max-w-full items-center overflow-hidden">
      <Image
        src={`/assets/${logo}`}
        alt={logoAltText}
        width={config?.base.header.logo.width}
        height={config?.base.header.logo.height}
      />
    </span>
  ) : null

  return (
    <>
      <PageHeader className={className}>
        <div
          className={
            children
              ? 'flex flex-wrap items-center gap-x-4'
              : 'flex flex-col md:flex-row gap-4 md:items-center justify-between'
          }
        >
          {homepageHref ? (
            <Link
              className={children ? 'leading-[0]' : undefined}
              boxContent
              href={homepageHref}
              aria-labelledby="logo-link-label"
            >
              <span id="logo-link-label" hidden>
                {t('default_homepage_label', {
                  organization: config?.base.municipality_display_name,
                })}
              </span>
              {logoElement}
            </Link>
          ) : (
            logoElement
          )}
          {children}
          {config && config.base.supportedLanguages.length > 1 && (
            <LanguageSwitch />
          )}
        </div>
      </PageHeader>
    </>
  )
}

export { Header }
