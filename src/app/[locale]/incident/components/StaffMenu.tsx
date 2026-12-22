'use client'

import { useTranslations } from 'next-intl'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react'
import { useMediaQuery } from 'usehooks-ts'
import { IconLogout, IconMenu2, IconX } from '@tabler/icons-react'
import { Header } from '@/app/[locale]/components/Header'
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
  const { featureFlags } = useConfig()
  const showV1 = featureFlags?.showStandardTextAdminV1 ?? true
  const showV2 = featureFlags?.showStandardTextAdminV2
  if (!session) return <Header />

  function logout() {
    useFormStore.getState().resetForm()
    session?.logout()
  }

  const menu = (onNavigate?: () => void) => (
    <>
      <StaffSearch key={path} api={session.api} />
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

        <LinkButton inline onClick={logout}>
          <IconLogout size={20} aria-hidden /> {t('logout')}
        </LinkButton>
      </nav>
    </>
  )

  if (!mobile) return <Header>{menu()}</Header>
  return (
    <Header>
      <Popover
        key={path}
        className="flex flex-1 items-center justify-between text-lg"
      >
        {({ open, close }) => (
          <>
            <strong>{t('title')}</strong>
            <PopoverButton
              aria-label={t('menu')}
              className="grid size-14 place-items-center text-inherit"
            >
              {open ? <IconX aria-hidden /> : <IconMenu2 aria-hidden />}
            </PopoverButton>
            <PopoverPanel className="staff-panel top-full end-0 w-[min(21rem,94vw)] max-h-[calc(100dvh-4rem)] text-base">
              {menu(close)}
            </PopoverPanel>
          </>
        )}
      </Popover>
    </Header>
  )
}
