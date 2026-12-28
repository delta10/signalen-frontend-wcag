import { Link } from '@/components'
import { useConfig } from '@/contexts/ConfigContext'
import { useTranslations } from 'next-intl'

export const OrganizationLogo = () => {
  const { base } = useConfig()
  const { logo } = base.header
  const t = useTranslations('current_organisation')
  const organization = base.municipality_display_name

  if (!logo.url) return null

  const image = (
    <picture className="inline-flex max-w-full items-center">
      {logo.dark_mode_url && (
        <source
          media="(prefers-color-scheme: dark)"
          srcSet={logo.dark_mode_url}
        />
      )}
      <img
        src={logo.url}
        alt={logo.alt || t('default_logo_label', { organization })}
        width={logo.width}
        height={logo.height}
        className="max-h-20 object-contain"
      />
    </picture>
  )

  return base.links.home ? (
    <Link
      boxContent
      href={base.links.home}
      aria-label={t('default_homepage_label', { organization })}
    >
      {image}
    </Link>
  ) : (
    image
  )
}
