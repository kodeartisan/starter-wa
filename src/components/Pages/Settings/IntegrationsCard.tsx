// src/components/Pages/Settings/IntegrationsCard.tsx
import { Stack } from '@mantine/core'
import React from 'react'
import SettingsCard from './SettingsCard'
import SettingsListItem from './SettingsListItem'

interface Props {
  onAiSettings: () => void
}

/**
 * @component IntegrationsCard
 * @description A settings card for managing third-party integrations, such as AI services.
 * Extracted from PageSettings.
 */
const IntegrationsCard: React.FC<Props> = ({ onAiSettings }) => {
  const items = [
    {
      label: 'AI Settings',
      description: 'Configure your AI provider and API keys.',
      icon: 'tabler:robot',
      onClick: onAiSettings,
    },
  ]

  return (
    <SettingsCard
      title="Integrations & AI"
      description="Connect with other services and enable AI features."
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

export default IntegrationsCard
