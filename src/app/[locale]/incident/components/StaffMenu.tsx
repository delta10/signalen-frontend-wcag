'use client'

import clsx from 'clsx'
import { useTranslations } from 'next-intl'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react'
import { useMediaQuery } from 'usehooks-ts'
import { IconLogout, IconMenu2, IconX } from '@tabler/icons-react'
import { Header } from '@/app/[locale]/components/Header'
import { Button, Link } from '@/components'
import { NextLinkWrapper } from '@/components/ui/NextLinkWrapper'
import { useConfig } from '@/contexts/ConfigContext'
import { usePathname } from '@/routing/navigation'
import { useFormStore } from '@/store/form_store'
import { useStaff } from './StaffContext'
import { StaffSearch } from './StaffSearch'

export function StaffMenu() {
  const session = useStaff()
  const path = usePathname()
  const t = useTranslations('backoffice')
  const mobile = useMediaQuery('(max-width: 69rem)')
  const { featureFlags } = useConfig()
  const textVersion = featureFlags?.showStandardTextAdminV2 ? 'v2' : 'v1'
  if (!session) return <Header />

  const headerClass = clsx(
    'relative !border-b !border-subtle *:!max-w-7xl [&_img]:w-auto',
    mobile
      ? '*:!py-0 [&_img]:max-h-10 [&_img]:max-w-24'
      : '*:!py-3 [&_img]:max-h-14 [&_img]:max-w-32'
  )
  const itemClass = clsx(
    'inline-flex min-h-12 items-center gap-1.5 underline-offset-4 hover:underline',
    mobile && 'w-full border-b border-subtle px-4 py-3'
  )
  const linkClass = clsx(itemClass, '!text-inherit', !mobile && 'font-semibold')

  function logout() {
    useFormStore.getState().resetForm()
    session?.logout()
  }

  const menu = (onNavigate?: () => void) => (
    <>
      <StaffSearch key={path} api={session.api} mobile={mobile} />
      <nav
        aria-label={t('navigation')}
        className="flex flex-wrap items-center gap-x-4 [--utrecht-link-text-decoration:none]"
      >
        <Link className={linkClass} href="/manage/incidents">
          {t('overview')}
        </Link>
        <NextLinkWrapper
          href="/incident"
          className={clsx(
            itemClass,
            'font-bold text-primary',
            mobile ? '!underline' : 'shadow-[inset_0_-3px_currentColor]'
          )}
          aria-current="location"
          onClick={onNavigate}
        >
          {t('report')}
        </NextLinkWrapper>
        <Link className={linkClass} href="/manage/signalering">
          {t('monitoring')}
        </Link>
        {session.canEditTexts && (
          <Link
            className={linkClass}
            href={`/manage/${textVersion}/standaardteksten`}
          >
            {t('standard_texts')}
          </Link>
        )}
        {session.canAccessSettings && (
          <Link className={linkClass} href="/instellingen/">
            {t('settings')}
          </Link>
        )}

        <button
          type="button"
          onClick={logout}
          className={clsx(
            linkClass,
            'dashed-focus',
            !mobile && 'border-s border-subtle ps-4'
          )}
        >
          <IconLogout size={20} aria-hidden /> {t('logout')}
        </button>
      </nav>
    </>
  )

  if (!mobile) return <Header className={headerClass}>{menu()}</Header>
  return (
    <Header className={headerClass}>
      <Popover
        key={path}
        className="flex flex-1 items-center justify-between text-lg"
      >
        {({ open, close }) => (
          <>
            <strong>{t('title')}</strong>
            <PopoverButton
              as={Button}
              purpose="subtle"
              iconOnly
              iconStart={
                open ? <IconX aria-hidden /> : <IconMenu2 aria-hidden />
              }
              label={t('menu')}
              className="!size-14"
            />
            <PopoverPanel className="absolute end-0 top-full z-50 max-h-[calc(100dvh-4rem)] w-[min(21rem,94vw)] overflow-auto overscroll-contain bg-document text-base shadow-bottom">
              {menu(close)}
            </PopoverPanel>
          </>
        )}
      </Popover>
    </Header>
  )
}
