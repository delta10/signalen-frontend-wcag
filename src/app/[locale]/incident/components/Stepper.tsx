import { useTranslations } from 'next-intl'
import { usePathname, pathToStep } from '@/routing/navigation'

export function useReportSteps() {
  const t = useTranslations()
  return [
    t('describe_report.heading'),
    t('describe_add.heading'),
    t('describe_contact.heading'),
    t('describe_summary.heading'),
  ]
}

export function Stepper() {
  const t = useTranslations('backoffice')
  const labels = useReportSteps()
  const step = pathToStep[usePathname()]

  return (
    <aside aria-label={t('steps')} className="hidden lg:block">
      <ol className="staff-steps">
        {labels.map((label, index) => (
          <li
            key={index}
            aria-current={index + 1 === step ? 'step' : undefined}
          >
            <span aria-hidden>{index + 1}</span>
            {label}
          </li>
        ))}
      </ol>
    </aside>
  )
}
