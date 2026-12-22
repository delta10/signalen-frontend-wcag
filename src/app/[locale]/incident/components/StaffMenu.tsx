'use client'

import { useTranslations } from 'next-intl'
import { Link, LinkButton } from '@/components'
import { NextLinkWrapper } from '@/components/ui/NextLinkWrapper'
import { useConfig } from '@/contexts/ConfigContext'
import { useFormStore } from '@/store/form_store'
import { useStaff } from './StaffContext'

export function StaffMenu() {
  const session = useStaff()
  const t = useTranslations('backoffice')
  const { base, featureFlags } = useConfig()
  const showV1 = featureFlags?.showStandardTextAdminV1 ?? true
  const showV2 = featureFlags?.showStandardTextAdminV2
  if (!session) return null

  return (
    <nav
      aria-label={t('navigation')}
      className="flex flex-wrap items-center gap-x-6 gap-y-3"
    >
      <Link href="/manage/incidents">{t('overview')}</Link>
      <NextLinkWrapper href="/incident">{t('report')}</NextLinkWrapper>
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
        {t('logout')}
      </LinkButton>
    </nav>
  )
}
