// src/components/Pages/Settings/CustomizationCard.tsx
import { Stack } from '@mantine/core'
import React from 'react'
import SettingsCard from './SettingsCard'
import SettingsListItem from './SettingsListItem' // Assuming SettingsListItem is in the same directory

interface Props {
  onManageLabels: () => void
  onManageCustomFields: () => void
}

/**
 * @component CustomizationCard
 * @description A settings card for managing user-defined customizations like labels and custom fields.
 * Extracted from PageSettings.
 */
const CustomizationCard: React.FC<Props> = ({
  onManageLabels,
  onManageCustomFields,
}) => {
  const items = [
    {
      label: 'Manage Labels',
      description: 'Create, edit, and organize contact labels.',
      icon: 'tabler:tags',
      onClick: onManageLabels,
    },
    {
      label: 'Manage Custom Fields',
      description:
        'Create, edit, and manage custom data fields for your contacts.',
      icon: 'tabler:list-details',
      onClick: onManageCustomFields,
    },
  ]

  return (
    <SettingsCard
      title="Customization"
      description="Personalize the extension to fit your workflow."
    >
      <Stack gap={0}>
        {items.map((item) => (
          <SettingsListItem
            key={item.label}
            icon={item.icon}
            label={item.label}
            description={item.description}
            onClick={item.onClick}
          />
        ))}
      </Stack>
    </SettingsCard>
  )
}

export default CustomizationCard
