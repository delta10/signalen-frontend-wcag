'use client'

import React, { Dispatch, SetStateAction, useState } from 'react'
import { clsx } from 'clsx'
import NestedCategoryCheckboxList from '@/app/[locale]/incident-map/components/NestedCategoryCheckboxList'
import { Drawer } from 'vaul'
import { useTranslations } from 'next-intl'
import { Category } from '@/types/category'
import { SpotlightSection } from '@/components'
import { Paragraph } from '@utrecht/component-library-react/dist/css-module'

type IncidentMapMobileSidebarProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  keepMapFocus: boolean
  categories: Category[]
  selectedSubCategories: string[]
  setSelectedSubCategories: Dispatch<SetStateAction<string[]>>
}

const IncidentMapMobileSidebar = ({
  open,
  onOpenChange,
  keepMapFocus,
  categories,
  selectedSubCategories,
  setSelectedSubCategories,
}: IncidentMapMobileSidebarProps) => {
  const tIncidentMap = useTranslations('incident_map')
  const filters = tIncidentMap('filters')

  const snapPoints = ['355px', 1]
  const [snap, setSnap] = useState<number | string | null>(snapPoints[0])

  return (
    <Drawer.Root
      snapPoints={snapPoints}
      activeSnapPoint={snap}
      setActiveSnapPoint={setSnap}
      modal={false}
      open={open}
      onOpenChange={onOpenChange}
    >
      <Drawer.Trigger
        aria-label={tIncidentMap('show_menu', { menu_object: filters })}
        className="w-full flex h-10 flex-shrink-0 items-center justify-center overflow-hidden bg-white px-4 text-base font-medium transition-all hover:bg-[#FAFAFA] dark:bg-[#161615] dark:hover:bg-[#1A1A19] shadow-top"
      >
        <DragHandle />
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Content
          className="fixed flex flex-col bg-white border border-gray-200 border-b-0 rounded-t-[10px] bottom-0 left-0 right-0 h-full max-h-[97%] mx-[-1px] dark:bg-[#161615] shadow-top z-20"
          onCloseAutoFocus={(event) => {
            if (keepMapFocus) event.preventDefault()
          }}
        >
          <div
            className={clsx('flex flex-col min-h-0 min-w-0 w-full px-4 pt-4', {
              'overflow-y-auto': snap === 1,
              'overflow-hidden': snap !== 1,
            })}
          >
            <Drawer.Close
              aria-label={tIncidentMap('close_menu', { menu_object: filters })}
            >
              <DragHandle className="mb-4" />
            </Drawer.Close>

            <Drawer.Description className="sr-only">
              {tIncidentMap('description')}
            </Drawer.Description>
            <SpotlightSection type="info">
              <Paragraph className="!text-lg">
                {tIncidentMap('description')}
              </Paragraph>
            </SpotlightSection>

            <div className="pb-20">
              <Drawer.Title className="text-xl my-2 font-medium text-gray-900">
                {filters}
              </Drawer.Title>

              <div className="flex flex-col gap-4">
                {categories.length > 0 && (
                  <NestedCategoryCheckboxList
                    categories={categories}
                    selectedSubCategories={selectedSubCategories}
                    setSelectedSubCategories={setSelectedSubCategories}
                    mobile
                  />
                )}
              </div>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

export default IncidentMapMobileSidebar

const DragHandle = ({ className }: { className?: string }) => (
  <div
    aria-hidden
    className={clsx(
      'mx-auto w-32 h-[0.3em] flex-shrink-0 rounded-full bg-primary',
      className
    )}
  />
)
