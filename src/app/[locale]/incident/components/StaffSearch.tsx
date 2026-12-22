import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useEventListener } from 'usehooks-ts'
import { IconChevronRight, IconSearch, IconX } from '@tabler/icons-react'
import { Button, Link, LinkButton, Textbox } from '@/components'
import type { StaffSession } from '@/services/backoffice/session'
import type { PaginatedPrivateSignalSerializerListList as SearchPage } from '@/services/client'

export function StaffSearch({ api }: Pick<StaffSession, 'api'>) {
  const t = useTranslations('backoffice')
  const tButton = useTranslations('general.button')
  const [search, setSearch] = useState({ query: '', page: 1, delay: 0 })
  const [results, setResults] = useState<SearchPage | 'error'>()
  const [dismissed, setDismissed] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const summary = useRef<HTMLDivElement>(null)
  const { query, page } = search

  function dismissOutside(event: Event) {
    if (
      query &&
      event.target instanceof Node &&
      !input.current?.form?.contains(event.target)
    ) {
      setDismissed(true)
    }
  }
  useEventListener('pointerdown', dismissOutside)
  useEventListener('focusin', dismissOutside)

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
    setDismissed(false)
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
    <form
      role="search"
      className="staff-search"
      onSubmit={(event) => {
        event.preventDefault()
        if (!query) return
        if (!response || dismissed) runSearch(query)
        summary.current?.focus()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && query) {
          event.preventDefault()
          event.stopPropagation()
          close()
        }
      }}
    >
      <Textbox
        type="search"
        ref={input}
        aria-label={t('search')}
        placeholder={t('search')}
        onFocus={() => setDismissed(false)}
        onChange={(event) => runSearch(event.target.value, 1, 350)}
        className="min-w-0 w-full !max-w-full"
        required
      />
      <Button type="submit" purpose="primary" aria-label={t('submit_search')}>
        <IconSearch aria-hidden />
      </Button>
      <section
        hidden={!query || dismissed}
        aria-label={t('search')}
        className="staff-results"
      >
        <div className="flex items-center justify-between gap-1">
          <div
            ref={summary}
            tabIndex={-1}
            role="status"
            className="text-sm font-bold"
          >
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
            inline
            type="button"
            className="inline-flex items-center justify-center !size-8 shrink-0"
            aria-label={tButton('close')}
            onClick={close}
          >
            <IconX size={18} aria-hidden />
          </LinkButton>
        </div>
        {reports.length > 0 && (
          <ul>
            {reports.map(({ id, id_display, text }) => (
              <li key={id}>
                <Link href={`/manage/incident/${id}`}>
                  <span className="line-clamp-2">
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
    </form>
  )
}
