'use client'

import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Alert, Button, Link, LinkButton, Paragraph } from '@/components'
import { useConfig } from '@/contexts/ConfigContext'
import { getStaffSession, StaffSession } from '@/services/backoffice/session'
import { useFormStore } from '@/store/form_store'
import { pathToStep, redirect, usePathname } from '@/routing/navigation'
import { FormStep } from '@/types/form'
import { NextLinkWrapper } from '@/components/ui/NextLinkWrapper'

const StaffContext = createContext<StaffSession | null>(null)
export const useStaff = () => useContext(StaffContext)

export function StaffProvider({ children }: PropsWithChildren) {
  const config = useConfig()
  const t = useTranslations('backoffice')
  const [session, setSession] = useState<StaffSession | null | 'error'>()
  const { staff, last_completed_step } = useFormStore(
    (state) => state.formState
  )
  const step = pathToStep[usePathname()]
  const locale = useLocale()

  useEffect(() => {
    let cancelled = false
    getStaffSession(config).then(
      (result) => {
        if (!cancelled) setSession(result)
      },
      () => {
        if (!cancelled) setSession('error')
      }
    )
    const onStorage = ({ key }: StorageEvent) => {
      if (!key || key === 'accessToken' || key === 'oauthDomain')
        window.location.reload()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      cancelled = true
      window.removeEventListener('storage', onStorage)
    }
  }, [config])

  if (session === undefined)
    return <Paragraph role="status">{t('loading')}</Paragraph>
  if (session === 'error' || (staff && staff.userId !== session?.userId)) {
    return (
      <main className="max-w-3xl mx-auto p-4 flex flex-col gap-4 items-start">
        <Alert type="error" role="alert">
          {t('session_error')}
        </Alert>
        <Link href="/manage/incidents">{t('overview')}</Link>
        <Button purpose="secondary" onClick={() => window.location.reload()}>
          {t('retry')}
        </Button>
        <LinkButton
          onClick={() => {
            useFormStore.getState().resetForm()
            window.location.replace('/')
          }}
        >
          {t('discard')}
        </LinkButton>
      </main>
    )
  }
  // An existing public draft needs staff fields before continuing. A category
  // change also invalidates the answers from the previous category.
  if (
    session &&
    step >= FormStep.STEP_2_ADD &&
    step <= FormStep.STEP_4_SUMMARY &&
    (!staff || step > last_completed_step + 1)
  ) {
    redirect({ href: '/incident', locale })
  }
  return (
    <StaffContext.Provider value={session}>{children}</StaffContext.Provider>
  )
}

export function StaffMenu() {
  const session = useStaff()
  const t = useTranslations('backoffice')
  if (!session) return null

  return (
    <nav
      aria-label={t('navigation')}
      className="flex flex-wrap items-center gap-x-5 gap-y-3 font-semibold"
    >
      <Link href="/manage/incidents">{t('overview')}</Link>
      <NextLinkWrapper href="/incident">{t('report')}</NextLinkWrapper>
      <Link href="/manage/signalering">{t('monitoring')}</Link>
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
