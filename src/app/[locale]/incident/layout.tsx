import { Layout } from '@/types/layout'
import { NextIntlClientProvider, useMessages } from 'next-intl'
import { Article, PageBody, PageLayout } from '@/components'
import {
  StaffProvider,
  StaffMenu,
} from '@/app/[locale]/incident/components/StaffContext'
import { Header } from '@/app/[locale]/components/Header'
import { Footer } from '@/app/[locale]/components/Footer'
import React from 'react'
import { IncidentScrollToTopOnRoute } from '@/app/[locale]/incident/components/IncidentScrollToTopOnRoute'

export default function IncidentLayout({ children }: Layout) {
  const messages = useMessages()

  return (
    <NextIntlClientProvider messages={messages}>
      <StaffProvider>
        <IncidentScrollToTopOnRoute />
        <PageLayout>
          <Header>
            <StaffMenu />
          </Header>
          <PageBody>
            <Article className="max-w-3xl mx-auto px-4 lg:px-0">
              {children}
            </Article>
          </PageBody>
          <Footer />
        </PageLayout>
      </StaffProvider>
    </NextIntlClientProvider>
  )
}
