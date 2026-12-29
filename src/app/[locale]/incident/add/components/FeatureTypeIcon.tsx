import NextImage from 'next/image'
import { Icon } from '@/components'

interface FeatureIconProps {
  isSelected?: boolean
  isFocused?: boolean
  iconUrl?: string
}

export const FeatureTypeIcon = ({
  isSelected = false,
  isFocused = false,
  iconUrl,
}: FeatureIconProps) => {
  if (isFocused && !isSelected) {
    return <div className="focused-map-marker" aria-hidden="true" />
  }

  return (
    <Icon className="feature-type-icon">
      <NextImage
        unoptimized
        width={28}
        height={28}
        className="size-full object-contain"
        src={
          isSelected
            ? '/assets/images/feature-selected-marker.svg'
            : iconUrl || '/assets/images/feature-default-marker.svg'
        }
        alt=""
      />
    </Icon>
  )
}
