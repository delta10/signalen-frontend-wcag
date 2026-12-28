import { ReportIcon } from '@/components/ui/ReportIcon'
import type { Category } from '@/types/category'

export const CategoryLabelWithIcon = ({ category }: { category: Category }) => (
  <span className="flex gap-3 items-center">
    <ReportIcon url={category._links?.['sia:icon']?.href} />
    {category.name}
  </span>
)
