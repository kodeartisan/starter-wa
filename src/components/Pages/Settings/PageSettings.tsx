// src/components/Pages/Settings/PageSettings.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import { Icon } from '@iconify/react'
import {
  Card,
  rem,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  UnstyledButton,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import React from 'react'
import ModalAiSettings from './Modal/ModalAiSettings'
import ModalBackupRestore from './Modal/ModalBackupRestore'
import ModalManageLabels from './Modal/ModalManageLabels'

// ++ ADDED: Import the new label management modal

const PageSettings: React.FC = () => {
  const [aiSettingsOpened, { open: openAiSettings, close: closeAiSettings }] =
    useDisclosure(false)
  const [
    backupRestoreOpened,
    { open: openBackupRestore, close: closeBackupRestore },
  ] = useDisclosure(false)
  // ++ ADDED: State management for the new label management modal
  const [
    manageLabelsOpened,
    { open: openManageLabels, close: closeManageLabels },
  ] = useDisclosure(false)

  // ++ MODIFIED: Added a new item for Label Management
  const settingsItems = [
    {
      label: 'AI',
      icon: 'tabler:robot',
      onClick: openAiSettings,
    },
    {
      label: 'Labels',
      icon: 'tabler:tags',
      onClick: openManageLabels,
    },
    {
      label: 'Backup',
      icon: 'tabler:database-export',
      onClick: openBackupRestore,
    },
  ]

  return (
    <>
      <LayoutPage title="Settings" width={500}>
        <Stack p="md">
          <SimpleGrid cols={3}>
            {settingsItems.map((item) => (
              <SettingsCard
                key={item.label}
                icon={item.icon}
                label={item.label}
                onClick={item.onClick}
              />
            ))}
          </SimpleGrid>
        </Stack>
      </LayoutPage>

      <ModalAiSettings opened={aiSettingsOpened} onClose={closeAiSettings} />
      <ModalBackupRestore
        opened={backupRestoreOpened}
        onClose={closeBackupRestore}
      />
      {/* ++ ADDED: Render the new modal component */}
      <ModalManageLabels
        opened={manageLabelsOpened}
        onClose={closeManageLabels}
      />
    </>
  )
}

// Reusable card component for a consistent look and feel
const SettingsCard = ({
  icon,
  label,
  onClick,
  disabled = false,
}: {
  icon: string
  label: string
  onClick: () => void
  disabled?: boolean
}) => {
  return (
    <UnstyledButton
      onClick={onClick}
      disabled={disabled}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Card radius="md" p="md">
        <Stack align="center" gap="sm">
          <ThemeIcon
            variant="light"
            size={rem(50)}
            radius="md"
            color={disabled ? 'gray' : 'teal'}
          >
            <Icon icon={icon} fontSize={rem(28)} />
          </ThemeIcon>
          <Text fw={500} size="sm" ta="center">
            {label}
          </Text>
        </Stack>
      </Card>
    </UnstyledButton>
  )
}

export default PageSettings
