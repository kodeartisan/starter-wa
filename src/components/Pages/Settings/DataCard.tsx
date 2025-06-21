// src/components/Pages/Settings/DataCard.tsx
import { Stack } from '@mantine/core'
import React from 'react'
import SettingsCard from './SettingsCard'
import SettingsListItem from './SettingsListItem'

interface Props {
  onBackupRestore: () => void
  onExportSettings: () => void
}

/**
 * @component DataCard
 * @description A settings card for data management features like backup, restore, and export settings.
 * Extracted from PageSettings.
 */
const DataCard: React.FC<Props> = ({ onBackupRestore, onExportSettings }) => {
  const items = [
    {
      label: 'Backup & Restore',
      description: 'Save all your data to a file or restore from a backup.',
      icon: 'tabler:database-export',
      onClick: onBackupRestore,
    },
    {
      label: 'Export Column Settings',
      description: 'Choose which columns to include in exported files.',
      icon: 'tabler:columns',
      onClick: onExportSettings,
    },
  ]
  return (
    <SettingsCard
      title="Data Management"
      description="Manage your application data."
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

export default DataCard
