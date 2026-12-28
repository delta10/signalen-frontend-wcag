import NextImage from 'next/image'
import React from 'react'
import { Icon } from '@/components'

interface FeatureIconProps {
  isSelected?: boolean
  isFocused?: boolean
  iconUrl?: string
}

export const FeatureTypeIcon: React.FC<FeatureIconProps> = ({
  isSelected = false,
  isFocused = false,
  iconUrl,
}) => {
  if (isSelected) {
    return (
      <Icon>
        <NextImage
          unoptimized
          width={28}
          height={28}
          className="w-full h-auto"
          src="/assets/images/feature-selected-marker.svg"
          alt="Selected marker"
        />
      </Icon>
    )
  }

  if (isFocused) {
    return (
      <Icon>
        <div className="focused-map-marker"></div>
      </Icon>
    )
  }

  return (
    <Icon>
      <NextImage
        unoptimized
        width={28}
        height={28}
        className="w-full h-auto"
        src={iconUrl || '/assets/images/feature-default-marker.svg'}
        alt="Feature marker"
      />
    </Icon>
  )
}
