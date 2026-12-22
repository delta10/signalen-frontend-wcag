'use client'

import type { PropsWithChildren } from 'react'
import { useTranslations } from 'next-intl'
import { IconLogout } from '@tabler/icons-react'
import { Header } from '@/app/[locale]/components/Header'
import { Footer } from '@/app/[locale]/components/Footer'
import { Article, Link, LinkButton, PageBody, PageLayout } from '@/components'
import { NextLinkWrapper } from '@/components/ui/NextLinkWrapper'
import { useConfig } from '@/contexts/ConfigContext'
import { pathToStep, usePathname } from '@/routing/navigation'
import { useFormStore } from '@/store/form_store'
import { useStaff } from './StaffContext'
import { StaffSearch } from './StaffSearch'
import { Stepper } from './Stepper'
import './staff.css'

function StaffMenu() {
  const session = useStaff()
  const t = useTranslations('backoffice')
  const { base, featureFlags } = useConfig()
  const showV1 = featureFlags?.showStandardTextAdminV1 ?? true
  const showV2 = featureFlags?.showStandardTextAdminV2
  const path = usePathname()
  if (!session) return null

  return (
    <>
      <strong>{t('title')}</strong>
      <StaffSearch key={path} api={session.api} />
      <nav
        aria-label={t('navigation')}
        className="flex flex-wrap items-center gap-x-6 gap-y-3"
      >
        <Link href="/manage/incidents">{t('overview')}</Link>
        <NextLinkWrapper href="/incident" className="staff-current">
          {t('report')}
        </NextLinkWrapper>
        <Link href="/manage/signalering">{t('monitoring')}</Link>
        {session.canEditTexts && showV1 && (
          <Link href="/manage/v1/standaardteksten">
            {t('standard_texts')}
            {showV2 && ' (v1)'}
          </Link>
        )}
        {session.canEditTexts && showV2 && (
          <Link href="/manage/v2/standaardteksten">
            {t('standard_texts')}
            {showV1 && ' (v2)'}
          </Link>
        )}
        {session.canAccessSettings && (
          <Link href="/instellingen/">{t('settings')}</Link>
        )}
        {base.links.help && <Link href={base.links.help}>{t('help')}</Link>}
        <LinkButton
          inline
          onClick={() => {
            useFormStore.getState().resetForm()
            session.logout()
          }}
        >
          <IconLogout aria-hidden size={20} /> {t('logout')}
        </LinkButton>
      </nav>
    </>
  )
}

export function IncidentFrame({ children }: PropsWithChildren) {
  const session = useStaff()
  const step = pathToStep[usePathname()]
  const showSteps = !!session && step >= 1 && step <= 4

  return (
    <PageLayout className={session ? 'staff-layout' : undefined}>
      <Header>
        <StaffMenu />
      </Header>
      <PageBody>
        <div className={showSteps ? 'staff-content' : undefined}>
          {showSteps && <Stepper />}
          <Article
            className={showSteps ? 'min-w-0' : 'max-w-3xl mx-auto px-4 lg:px-0'}
          >
            {children}
          </Article>
        </div>
      </PageBody>
      <Footer />
    </PageLayout>
  )
}
