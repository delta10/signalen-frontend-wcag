import { Layout } from '@/types/layout'
import { NextIntlClientProvider, useMessages } from 'next-intl'
import { StaffProvider } from './components/StaffContext'
import { Article, PageBody, PageLayout } from '@/components'
import { Header } from '@/app/[locale]/components/Header'
import { Footer } from '@/app/[locale]/components/Footer'
import { StaffMenu } from './components/StaffMenu'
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
