import { Layout } from '@/types/layout'
import { NextIntlClientProvider, useMessages } from 'next-intl'
import { StaffProvider } from './components/StaffContext'
import { IncidentFrame } from './components/IncidentFrame'
import React from 'react'
import { IncidentScrollToTopOnRoute } from '@/app/[locale]/incident/components/IncidentScrollToTopOnRoute'

export default function IncidentLayout({ children }: Layout) {
  const messages = useMessages()

  return (
    <NextIntlClientProvider messages={messages}>
      <StaffProvider>
        <IncidentScrollToTopOnRoute />
        <IncidentFrame>{children}</IncidentFrame>
      </StaffProvider>
    </NextIntlClientProvider>
  )
}
