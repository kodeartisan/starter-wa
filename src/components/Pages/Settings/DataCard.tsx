// src/components/Pages/Settings/DataCard.tsx
import useLicense from '@/hooks/useLicense' // ++ MODIFIED: Imported useLicense
import { Stack } from '@mantine/core'
import React from 'react'
import SettingsCard from './SettingsCard'
import SettingsListItem from './SettingsListItem'

interface Props {
  onBackupRestore: () => void
  onExportSettings: () => void
}

const DataCard: React.FC<Props> = ({ onBackupRestore, onExportSettings }) => {
  const license = useLicense() // ++ ADDED: Initialize license hook
  const items = [
    {
      label: 'Backup & Restore',
      description: 'Save all your data to a file or restore from a backup.',
      icon: 'tabler:database-export',
      onClick: onBackupRestore,
      // ++ MODIFIED: Pass the isProFeature prop based on license status.
      isProFeature: license.isFree(),
    },
    {
      label: 'Export Column Settings',
      description: 'Choose which columns to include in exported files.',
      icon: 'tabler:columns',
      onClick: onExportSettings,
      isProFeature: false, // This is a free feature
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
            // ++ MODIFIED: Pass the isProFeature prop to the list item.
            isProFeature={item.isProFeature}
          />
        ))}
      </Stack>
    </SettingsCard>
  )
}

export default DataCard
