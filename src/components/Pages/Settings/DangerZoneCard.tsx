// src/components/Pages/Settings/DangerZoneCard.tsx
import { Stack } from '@mantine/core'
import React from 'react'
import SettingsCard from './SettingsCard'
import SettingsListItem from './SettingsListItem'

interface Props {
  onClearHistory: () => void
  onClearStatuses: () => void
  isCleaning: boolean
}

/**
 * @component DangerZoneCard
 * @description A settings card for potentially destructive actions like clearing data.
 * Extracted from PageSettings.
 */
const DangerZoneCard: React.FC<Props> = ({
  onClearHistory,
  onClearStatuses,
  isCleaning,
}) => {
  const items = [
    {
      label: 'Clear Broadcast History',
      description: 'Permanently delete all broadcast and recipient records.',
      icon: 'tabler:trash-x',
      onClick: onClearHistory,
      isDanger: true,
    },
    {
      label: 'Clear All Statuses',
      description: 'Permanently delete all drafted and posted statuses.',
      icon: 'tabler:trash-x',
      onClick: onClearStatuses,
      isDanger: true,
    },
  ]

  return (
    <SettingsCard
      title="Danger Zone"
      description="These actions are permanent and cannot be undone."
    >
      <Stack gap={0}>
        {items.map((item) => (
          <SettingsListItem
            key={item.label}
            icon={item.icon}
            label={item.label}
            description={item.description}
            onClick={item.onClick}
            isDanger={item.isDanger}
            disabled={isCleaning}
          />
        ))}
      </Stack>
    </SettingsCard>
  )
}

export default DangerZoneCard
