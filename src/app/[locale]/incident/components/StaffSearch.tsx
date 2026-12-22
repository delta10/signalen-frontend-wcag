import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { IconChevronRight, IconSearch, IconX } from '@tabler/icons-react'
import { Button, Link, LinkButton, Textbox } from '@/components'
import type { StaffSession } from '@/services/backoffice/session'
import type { PaginatedPrivateSignalSerializerListList as SearchPage } from '@/services/client'

export function StaffSearch({ api }: Pick<StaffSession, 'api'>) {
  const t = useTranslations('backoffice')
  const tButton = useTranslations('general.button')
  const [search, setSearch] = useState({ query: '', page: 1, delay: 0 })
  const [results, setResults] = useState<SearchPage | 'error'>()
  const input = useRef<HTMLInputElement>(null)
  const summary = useRef<HTMLDivElement>(null)
  const { query, page } = search

  useEffect(() => {
    if (!search.query) return
    let request: ReturnType<typeof api.v1PrivateSearchList> | undefined
    const timer = setTimeout(() => {
      request = api.v1PrivateSearchList(
        '-created_at',
        search.page,
        10,
        search.query
      )
      request.then(setResults, () => {
        if (!request?.isCancelled) setResults('error')
      })
    }, search.delay)
    return () => {
      clearTimeout(timer)
      request?.cancel()
    }
  }, [api, search])

  function runSearch(text: string, page = 1, delay = 0) {
    setResults(undefined)
    setSearch({ query: text.trim(), page, delay })
  }

  function showPage(page: number) {
    runSearch(query, page)
    summary.current?.focus()
  }

  function close() {
    runSearch('')
    if (input.current) {
      input.current.value = ''
      input.current.focus()
    }
  }

  const response = results === 'error' ? undefined : results
  const reports = response?.results ?? []
  return (
    <>
      <form
        role="search"
        className="staff-search"
        onSubmit={(event) => {
          event.preventDefault()
          if (!query) return
          if (!response) runSearch(query)
          summary.current?.focus()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close()
        }}
      >
        <Textbox
          type="search"
          ref={input}
          aria-label={t('search')}
          placeholder={t('search')}
          onChange={(event) => runSearch(event.target.value, 1, 350)}
          className="min-w-0 w-full !max-w-full"
          required
        />
        <Button type="submit" purpose="primary" aria-label={t('submit_search')}>
          <IconSearch aria-hidden />
        </Button>
      </form>
      <section
        hidden={!query}
        aria-label={t('search')}
        className="staff-results"
        onKeyDown={(event) => {
          if (event.key === 'Escape') close()
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <div ref={summary} tabIndex={-1} role="status" className="font-bold">
            {query && !results && t('search_loading')}
            {results === 'error' && t('search_error')}
            {response &&
              (reports.length
                ? t('search_results', {
                    page,
                    count: response.count ?? reports.length,
                  })
                : t('no_results'))}
          </div>
          <LinkButton
            type="button"
            className="inline-flex items-center gap-1"
            onClick={close}
          >
            <IconX size={18} aria-hidden /> {tButton('close')}
          </LinkButton>
        </div>
        {reports.length > 0 && (
          <ul className="mt-2">
            {reports.map(({ id, id_display, text }) => (
              <li key={id}>
                <Link href={`/manage/incident/${id}`}>
                  <span>
                    <strong>{id_display}</strong> – {text}
                  </span>
                  <IconChevronRight size={20} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap justify-between gap-2">
          {response?._links?.previous?.href && (
            <LinkButton type="button" onClick={() => showPage(page - 1)}>
              {t('previous_results')}
            </LinkButton>
          )}
          {response?._links?.next?.href && (
            <LinkButton
              type="button"
              className="ms-auto"
              onClick={() => showPage(page + 1)}
            >
              {t('next_results')}
            </LinkButton>
          )}
        </div>
      </section>
    </>
  )
}
