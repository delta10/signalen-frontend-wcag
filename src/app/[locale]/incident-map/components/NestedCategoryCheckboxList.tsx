import { FormFieldCheckbox, Icon } from '@/components'
import React, { Dispatch, SetStateAction, useState } from 'react'
import type { Category, ParentCategory } from '@/types/category'
import { IconChevronDown } from '@tabler/icons-react'
import { ReportIcon } from '@/components/ui/ReportIcon'
import { clsx } from 'clsx'
import { useTranslations } from 'next-intl'

type NestedCategoryCheckboxListProps = {
  categories: ParentCategory[]
  selectedSubCategories: string[] | null
  setSelectedSubCategories: Dispatch<SetStateAction<string[]>>
  mobile?: boolean
}

const categoryLabel = (category: Category) => (
  <span className="flex gap-3 items-center">
    <ReportIcon url={category._links?.['sia:icon']?.href} />
    {category.name}
  </span>
)

/**
 * `NestedCheckboxList` is a React component that renders a hierarchical list of categories
 * and subcategories using checkboxes. It's typically used to allow users to filter items
 * based on category selections.
 *
 * - Parent categories are displayed as checkable items.
 * - If a parent category's `configuration.show_children_in_filter` is `true` and it has subcategories,
 *   a toggle is shown to expand and collapse the list of subcategories.
 * - Subcategories are displayed as nested checkboxes beneath their parent, provided they are
 *   allowed by the `show_children_in_filter` flag.
 * - The component supports indeterminate and fully-checked states for parent checkboxes
 *   depending on the selection status of their subcategories.
 */
const NestedCheckboxList = ({
  categories,
  selectedSubCategories,
  setSelectedSubCategories,
  mobile = false,
}: NestedCategoryCheckboxListProps) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const t = useTranslations('incident_map')

  /**
   * Toggles the expanded/collapsed state of a category group by its slug.
   */
  const toggleExpand = (groupSlug: string) => {
    setExpanded((prev) => ({ ...prev, [groupSlug]: !prev[groupSlug] }))
  }

  /**
   * Retrieves an array of slugs for all subcategories under a given parent category.
   */
  const getSubcategorySlugs = (parentCategory: ParentCategory): string[] => {
    return parentCategory.sub_categories?.map((sub) => sub.slug) || []
  }

  /**
   * Toggles the selection state of a single subcategory.
   * If it's already selected, it gets removed; otherwise, it's added.
   */
  const toggleSubCategory = (slug: string) => {
    setSelectedSubCategories((prev) => {
      if (prev.includes(slug)) {
        return prev.filter((item) => item !== slug)
      } else {
        return [...prev, slug]
      }
    })
  }

  /**
   * Toggles the selection state of an entire parent category.
   * If all its subcategories are selected, it deselects them.
   * Otherwise, it selects all of its subcategories.
   */
  const toggleParentCategory = (parentCategory: ParentCategory) => {
    const subcategorySlugs = getSubcategorySlugs(parentCategory)

    // Check if all subcategories are already selected
    const allSelected = subcategorySlugs.every((slug) =>
      selectedSubCategories?.includes(slug)
    )

    if (allSelected) {
      // Deselect all subcategories of this parent
      setSelectedSubCategories((prev) =>
        prev.filter((slug) => !subcategorySlugs.includes(slug))
      )
    } else {
      // Select all subcategories of this parent
      setSelectedSubCategories((prev) => {
        const newSelection = [...prev]
        subcategorySlugs.forEach((slug) => {
          if (!newSelection.includes(slug)) {
            newSelection.push(slug)
          }
        })
        return newSelection
      })
    }
  }

  /**
   * Determines whether all subcategories under a parent category are selected.
   */
  const isParentCategorySelected = (
    parentCategory: ParentCategory
  ): boolean => {
    const subcategorySlugs = getSubcategorySlugs(parentCategory)

    return (
      subcategorySlugs.length > 0 &&
      subcategorySlugs.every((slug) => selectedSubCategories?.includes(slug))
    )
  }

  /**
   * Determines whether some (but not all) subcategories under a parent category are selected.
   * Useful for showing an indeterminate checkbox state.
   */
  const isParentCategoryIndeterminate = (
    parentCategory: ParentCategory
  ): boolean => {
    const subcategorySlugs = getSubcategorySlugs(parentCategory)
    const selectedCount = subcategorySlugs.filter((slug) =>
      selectedSubCategories?.includes(slug)
    ).length

    return selectedCount > 0 && selectedCount < subcategorySlugs.length
  }

  return (
    <div className="incident-map-categories divide-y divide-[var(--basis-color-default-border-subtle)]">
      {categories.map((category: ParentCategory) => {
        const isExpanded = expanded[category.slug] ?? false

        return (
          <div key={category.slug} className="py-4 first:pt-0">
            <div
              className={clsx(
                'flex items-center gap-3 min-h-11',
                mobile ? 'text-lg' : ''
              )}
            >
              <FormFieldCheckbox
                checked={isParentCategorySelected(category)}
                indeterminate={isParentCategoryIndeterminate(category)}
                label={categoryLabel(category)}
                onChange={() => toggleParentCategory(category)}
              />

              {category.configuration?.show_children_in_filter &&
                Boolean(category.sub_categories?.length) && (
                  <button
                    className="flex-1 flex justify-end items-center min-h-11 p-2 text-[var(--basis-color-action-1-color-default)] hover:bg-[var(--basis-color-default-bg-hover)]"
                    onClick={() => toggleExpand(category.slug)}
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={
                      isExpanded ? `subcat-group-${category.slug}` : undefined
                    }
                    aria-label={t(
                      isExpanded ? 'collapse_category' : 'expand_category',
                      { category: category.name }
                    )}
                  >
                    <Icon
                      className={`transition-transform w-5 h-5 max-w-5 max-h-5 duration-300 ${isExpanded ? 'rotate-180' : 'rotate-0'}`}
                    >
                      <IconChevronDown />
                    </Icon>
                  </button>
                )}
            </div>

            {isExpanded && (
              <div id={`subcat-group-${category.slug}`} className="ml-8">
                {category.configuration?.show_children_in_filter &&
                  category.sub_categories?.length &&
                  category.sub_categories.map((subCategory) => {
                    return (
                      <div
                        key={subCategory.slug}
                        className={clsx(
                          'flex items-center mt-3 gap-3',
                          mobile ? 'text-lg' : ''
                        )}
                      >
                        <FormFieldCheckbox
                          checked={selectedSubCategories?.includes(
                            subCategory.slug
                          )}
                          label={categoryLabel(subCategory)}
                          onChange={() => toggleSubCategory(subCategory.slug)}
                        />
                      </div>
                    )
                  })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default NestedCheckboxList
