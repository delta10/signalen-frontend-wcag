import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { IconSearch } from '@tabler/icons-react'
import { Button, Link, LinkButton, Textbox } from '@/components'
import type { StaffSession } from '@/services/backoffice/session'
import type { PaginatedPrivateSignalSerializerListList as SearchPage } from '@/services/client'

export function StaffSearch({ api }: Pick<StaffSession, 'api'>) {
  const t = useTranslations('backoffice')
  const [results, setResults] = useState<
    (SearchPage & { page: number }) | 'error' | 'loading'
  >()
  const input = useRef<HTMLInputElement>(null)
  const request = useRef(0)

  function clearResults() {
    request.current++
    setResults(undefined)
  }

  async function search(page = 1) {
    const query = input.current?.value.trim()
    if (!query) return
    const id = ++request.current
    input.current?.focus()
    setResults('loading')
    try {
      const response = await api.v1PrivateSearchList(
        '-created_at',
        page,
        10,
        query
      )
      if (request.current === id) setResults({ ...response, page })
    } catch {
      if (request.current === id) setResults('error')
    }
  }

  const response = typeof results === 'object' ? results : undefined
  const reports = response?.results ?? []
  return (
    <form
      role="search"
      className="staff-search relative flex gap-1"
      onSubmit={(event) => {
        event.preventDefault()
        search()
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) clearResults()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          clearResults()
          input.current?.focus()
        }
      }}
    >
      <Textbox
        type="search"
        ref={input}
        aria-label={t('search')}
        placeholder={t('search')}
        onChange={clearResults}
        className="min-w-0 w-full"
        required
      />
      <Button
        type="submit"
        purpose="primary"
        aria-label={t('submit_search')}
        className="!p-2"
      >
        <IconSearch aria-hidden />
      </Button>
      <span role="status" className="sr-only">
        {response &&
          reports.length > 0 &&
          t('search_results', {
            page: response.page,
            count: response.count ?? reports.length,
          })}
        {response && !reports.length && t('no_results')}
        {results === 'error' && t('search_error')}
      </span>
      <div
        className="staff-results"
        onMouseDown={(event) => {
          // Safari blurs the search field before firing the button click.
          if ((event.target as Element).closest('button, a'))
            event.preventDefault()
        }}
      >
        {results === 'loading' && t('loading')}
        {results === 'error' && t('search_error')}
        {response && !reports.length && t('no_results')}
        {response && reports.length > 0 && (
          <>
            {response._links?.previous?.href && (
              <LinkButton
                type="button"
                onClick={() => search(response.page - 1)}
              >
                {t('previous_results')}
              </LinkButton>
            )}
            <ul>
              {reports.map(({ id, id_display, text }) => (
                <li key={id}>
                  <Link
                    href={`/manage/incident/${id}`}
                    className="block p-2 break-words"
                  >
                    {id_display} – {text}
                  </Link>
                </li>
              ))}
            </ul>
            {response._links?.next?.href && (
              <LinkButton
                type="button"
                onClick={() => search(response.page + 1)}
              >
                {t('next_results')}
              </LinkButton>
            )}
          </>
        )}
      </div>
    </form>
  )
}
