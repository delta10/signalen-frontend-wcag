'use client'

import { LanguageSwitch } from '@/app/[locale]/components/LanguageSwitch'
import { OrganizationLogo } from '@/app/[locale]/components/OrganizationLogo'
import { ButtonLink, Heading, PageHeader } from '@/components'
import { useConfig } from '@/contexts/ConfigContext'
import { useTranslations } from 'next-intl'
import { useMediaQuery } from 'usehooks-ts'
import { clsx } from 'clsx'

import { IconArrowRight } from '@tabler/icons-react'
import { stepToPath } from '@/routing/navigation'
import { FormStep } from '@/types/form'

const IncidentMapHeader = () => {
  const config = useConfig()
  const tIncidentMap = useTranslations('incident_map')
  const isMobile = useMediaQuery('only screen and (max-width : 768px)', {
    initializeWithValue: false,
  })

  const createIncidentHref = stepToPath[FormStep.STEP_1_DESCRIPTION]
  const createIncidentButton = (
    <ButtonLink
      purpose="primary"
      iconEnd={<IconArrowRight />}
      href={createIncidentHref}
      target="_blank"
      rel="noopener noreferrer"
    >
      {tIncidentMap('create_incident')}
    </ButtonLink>
  )

  return (
    <>
      <PageHeader
        className={clsx('incident-map-header', isMobile ? 'mobile' : '')}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-4">
          <div className="flex flex-row items-center gap-6 md:gap-12">
            <OrganizationLogo />
            <Heading className={isMobile ? 'sr-only' : ''} level={1}>
              {tIncidentMap('heading')}
            </Heading>
          </div>

          {config.base.supportedLanguages.length > 1 && <LanguageSwitch />}
          {!isMobile && createIncidentButton}
        </div>
      </PageHeader>
    </>
  )
}

export { IncidentMapHeader }
