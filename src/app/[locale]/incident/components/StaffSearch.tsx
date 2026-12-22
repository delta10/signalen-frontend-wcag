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
  const hasResults = reports.length > 0
  return (
    <form
      role="search"
      className="relative flex min-w-0 flex-[1_1_18rem] gap-1"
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
        className="min-w-0 w-full !max-w-full"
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
      <div
        className="absolute inset-x-0 top-full z-50 max-h-[50vh] overflow-auto border bg-[var(--basis-color-default-bg-document,Canvas)] p-2"
        hidden={!results}
        onMouseDown={(event) => {
          // Safari blurs the search field before firing the button click.
          if ((event.target as Element).closest('button, a'))
            event.preventDefault()
        }}
      >
        <span role="status" className={hasResults ? 'sr-only' : undefined}>
          {results === 'loading' && t('search_loading')}
          {results === 'error' && t('search_error')}
          {response &&
            (hasResults
              ? t('search_results', {
                  page: response.page,
                  count: response.count ?? reports.length,
                })
              : t('no_results'))}
        </span>
        {response && hasResults && (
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
