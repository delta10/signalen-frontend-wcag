'use client'

import { useTranslations } from 'next-intl'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react'
import { useMediaQuery } from 'usehooks-ts'
import {
  IconHelpCircle,
  IconLogout,
  IconMenu2,
  IconX,
} from '@tabler/icons-react'
import { Link, LinkButton } from '@/components'
import { NextLinkWrapper } from '@/components/ui/NextLinkWrapper'
import { useConfig } from '@/contexts/ConfigContext'
import { usePathname } from '@/routing/navigation'
import { useFormStore } from '@/store/form_store'
import { useStaff } from './StaffContext'
import { StaffSearch } from './StaffSearch'
import './StaffMenu.css'

export function StaffMenu() {
  const session = useStaff()
  const path = usePathname()
  const t = useTranslations('backoffice')
  const mobile = useMediaQuery('(max-width: 69rem)')
  if (!session) return null

  if (mobile) {
    return (
      <Popover key={path} className="staff-mobile">
        {({ open, close }) => (
          <>
            <strong>{t('title')}</strong>
            <PopoverButton aria-label={t('menu')}>
              {open ? <IconX aria-hidden /> : <IconMenu2 aria-hidden />}
            </PopoverButton>
            <PopoverPanel className="staff-panel">
              <StaffSearch api={session.api} />
              <StaffLinks onNavigate={close} />
            </PopoverPanel>
          </>
        )}
      </Popover>
    )
  }

  return (
    <>
      <StaffSearch key={path} api={session.api} />
      <StaffLinks />
    </>
  )
}

function StaffLinks({ onNavigate }: { onNavigate?: () => void }) {
  const session = useStaff()
  const t = useTranslations('backoffice')
  const { base, featureFlags } = useConfig()
  const showV1 = featureFlags?.showStandardTextAdminV1 ?? true
  const showV2 = featureFlags?.showStandardTextAdminV2
  if (!session) return null

  return (
    <>
      <nav aria-label={t('navigation')} className="staff-nav">
        <Link href="/manage/incidents">{t('overview')}</Link>
        <NextLinkWrapper
          href="/incident"
          aria-current="location"
          onClick={onNavigate}
        >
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
      </nav>
      <div className="staff-actions">
        {base.links.help && (
          <Link href={base.links.help}>
            <IconHelpCircle size={20} aria-hidden /> {t('help')}
          </Link>
        )}
        <LinkButton
          inline
          onClick={() => {
            useFormStore.getState().resetForm()
            session.logout()
          }}
        >
          <IconLogout size={20} aria-hidden /> {t('logout')}
        </LinkButton>
      </div>
    </>
  )
}
