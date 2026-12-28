'use client'

import { LanguageSwitch } from '@/app/[locale]/components/LanguageSwitch'
import { OrganizationLogo } from '@/app/[locale]/components/OrganizationLogo'
import { PageHeader } from '@/components'
import { useConfig } from '@/contexts/ConfigContext'

const Header = () => {
  const config = useConfig()

  return (
    <PageHeader>
      <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
        <OrganizationLogo />
        {config.base.supportedLanguages.length > 1 && <LanguageSwitch />}
      </div>
    </PageHeader>
  )
}

export { Header }
