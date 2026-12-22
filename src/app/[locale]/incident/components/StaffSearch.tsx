import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useEventListener } from 'usehooks-ts'
import useDebounce from '@/hooks/useDebounce'
import { IconChevronRight, IconSearch, IconX } from '@tabler/icons-react'
import { Button, Link, LinkButton, Textbox } from '@/components'
import type { StaffSession } from '@/services/backoffice/session'
import type { PaginatedPrivateSignalSerializerListList as SearchPage } from '@/services/client'

export function StaffSearch({ api }: Pick<StaffSession, 'api'>) {
  const t = useTranslations('backoffice')
  const tButton = useTranslations('general.button')
  const [{ text, page }, setSearch] = useState({ text: '', page: 1 })
  const query = text.trim()
  const ready = useDebounce(text, 350) === text
  const [results, setResults] = useState<SearchPage | 'error'>()
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const summary = useRef<HTMLDivElement>(null)

  function trackFocus(event: Event) {
    const form = input.current?.form
    if (form) setOpen(event.composedPath().includes(form))
  }
  useEventListener('pointerdown', trackFocus)
  useEventListener('focusin', trackFocus)

  useEffect(() => {
    if (!query || !ready) return
    const request = api.v1PrivateSearchList('-created_at', page, 10, query)
    request.then(setResults, () => {
      if (!request.isCancelled) setResults('error')
    })
    return () => request.cancel()
  }, [api, query, ready, page])

  function search(text: string, page = 1) {
    setSearch({ text, page })
    setResults(undefined)
  }

  function close() {
    search('')
    input.current?.focus()
  }

  const response = results === 'error' ? undefined : results
  const reports = response?.results ?? []
  const count = response?.count ?? reports.length

  function pageButton(direction: 'previous' | 'next', target: number) {
    if (!response?._links?.[direction]?.href) return null
    return (
      <LinkButton
        type="button"
        className={direction === 'next' ? 'ms-auto' : undefined}
        onClick={() => {
          search(text, target)
          summary.current?.focus()
        }}
      >
        {t(`${direction}_results`)}
      </LinkButton>
    )
  }

  return (
    <form
      role="search"
      className="staff-search relative flex min-w-0 flex-[1_1_12rem]"
      onSubmit={(event) => {
        event.preventDefault()
        summary.current?.focus()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && text) {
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
        value={text}
        onChange={(event) => search(event.target.value)}
        className="min-w-0 w-full !max-w-full"
        required
      />
      <Button type="submit" purpose="primary" aria-label={t('submit_search')}>
        <IconSearch aria-hidden />
      </Button>
      <section
        hidden={!query || !open}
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
            {!results && ready && t('search_loading')}
            {results === 'error' && t('search_error')}
            {response &&
              (reports.length
                ? t('search_results', { page, count })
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
        <ul hidden={!reports.length}>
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
        <div className="flex flex-wrap gap-2">
          {pageButton('previous', page - 1)}
          {pageButton('next', page + 1)}
        </div>
      </section>
    </form>
  )
}
