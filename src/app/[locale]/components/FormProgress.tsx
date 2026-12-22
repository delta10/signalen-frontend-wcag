'use client'

import React from 'react'
import { useStaff } from '../incident/components/StaffContext'
import { useReportSteps } from '../incident/components/Stepper'
import { Heading, LinkButton, Icon } from '@/components/index'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/routing/navigation'
import { FormStep } from '@/types/form'
import { getCurrentStep, getPreviousStepPath } from '@/lib/utils/stepper'
import { IconChevronLeft } from '@tabler/icons-react'
import { ProgressBar } from './ProgressBar'

interface FormProgressProps {
  children?: React.ReactElement
}

const FormProgress = ({ children }: FormProgressProps) => {
  const t = useTranslations('general.form')
  const router = useRouter()
  const pathname = usePathname()
  const step = getCurrentStep(pathname)

  const session = useStaff()
  const labels = useReportSteps()

  if (session)
    return (
      <div>
        <Heading level={1}>
          {step}. {labels[step - 1]}
        </Heading>
        <div className="lg:hidden flex mt-3 flex-col">
          <span className="sr-only">
            {t('pre_heading', { current: step, max: labels.length })}
          </span>
          <ProgressBar value={step / labels.length} />
        </div>
      </div>
    )

  const back = () => {
    const previousStep = getPreviousStepPath(step)
    if (previousStep != null) {
      router.push(previousStep)
    }
  }

  if (step < FormStep.STEP_5_THANK_YOU) {
    return (
      <div className="flex flex-col gap-1">
        {step > FormStep.STEP_1_DESCRIPTION && (
          <div>
            <LinkButton className="!pl-0" onClick={() => back()}>
              <Icon>
                <IconChevronLeft />
              </Icon>
              {t('back_button')}
            </LinkButton>
          </div>
        )}

        <div className="flex flex-col gap-3 pb-2">
          {children}
          <ProgressBar value={step / 4} />
        </div>
      </div>
    )
  }
}

export default FormProgress
