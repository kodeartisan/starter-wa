// src/components/Pages/Settings/PageSettings.tsx

import LayoutPage from '@/components/Layout/LayoutPage'
import { Media, Setting, Status } from '@/constants'
import db from '@/libs/db'
import toast from '@/utils/toast'
import { Icon } from '@iconify/react'
import {
  Alert,
  Card,
  Divider,
  Group,
  rem,
  Stack,
  Switch,
  Text,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useStorage } from '@plasmohq/storage/hook'
import React, { useState } from 'react'
import ModalCustomField from '../MyContact/Modal/ModalCustomField'
import ModalAiSettings from './Modal/ModalAiSettings'
import ModalBackupRestore from './Modal/ModalBackupRestore'
import ModalExportSettings from './Modal/ModalExportSettings'
import ModalManageLabels from './Modal/ModalManageLabels'

// This is a helper component for rendering list items in the settings page.
const SettingsListItem = ({
  icon,
  label,
  description,
  onClick,
  disabled = false,
  isDanger = false,
}: {
  icon: string
  label: string
  description: string
  onClick: () => void
  disabled?: boolean
  isDanger?: boolean
}) => {
  return (
    <UnstyledButton
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'block',
        width: '100%',
        padding: 'var(--mantine-spacing-md)',
        borderRadius: 'var(--mantine-radius-md)',
        color: 'var(--mantine-color-text)',
        opacity: disabled ? 0.5 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
      className="mantine-focusable"
    >
      <Group wrap="nowrap" align="center">
        <ThemeIcon
          variant="light"
          size={rem(42)}
          radius="md"
          color={isDanger ? 'red' : disabled ? 'gray' : 'teal'}
        >
          <Icon icon={icon} fontSize={rem(24)} />
        </ThemeIcon>
        <div>
          <Text fw={500}>{label}</Text>
          <Text size="sm" c="dimmed">
            {description}
          </Text>
        </div>
      </Group>
    </UnstyledButton>
  )
}

const PageSettings: React.FC = () => {
  // State for various modals
  const [aiSettingsOpened, { open: openAiSettings, close: closeAiSettings }] =
    useDisclosure(false)
  const [
    backupRestoreOpened,
    { open: openBackupRestore, close: closeBackupRestore },
  ] = useDisclosure(false)
  const [
    manageLabelsOpened,
    { open: openManageLabels, close: closeManageLabels },
  ] = useDisclosure(false)
  const [
    exportSettingsOpened,
    { open: openExportSettings, close: closeExportSettings },
  ] = useDisclosure(false)
  const [
    manageCustomFieldsOpened,
    { open: openManageCustomFields, close: closeManageCustomFields },
  ] = useDisclosure(false)
  const [isCleaning, setIsCleaning] = useState(false)

  // ++ ADDED: State and handler for the color scheme toggle.
  const [scheme, setScheme] = useStorage(Setting.COLOR_SCHEME, 'light')
  const toggleColorScheme = () => {
    setScheme(scheme === 'dark' ? 'light' : 'dark')
  }

  // Data clearing handlers (e.g., handleClearBroadcastHistory) remain unchanged.
  const handleClearBroadcastHistory = async () => {
    // ... implementation
  }

  const settingCategories = [
    {
      category: 'Customization',
      description: 'Personalize the extension to fit your workflow.',
      items: [
        {
          label: 'Manage Labels',
          description: 'Create, edit, and organize contact labels.',
          icon: 'tabler:tags',
          onClick: openManageLabels,
        },
        {
          label: 'Manage Custom Fields',
          description:
            'Create, edit, and manage custom data fields for your contacts.',
          icon: 'tabler:list-details',
          onClick: openManageCustomFields,
        },
      ],
    },
    {
      category: 'Integrations & AI',
      description: 'Connect with other services and enable AI features.',
      items: [
        {
          label: 'AI Settings',
          description: 'Configure your AI provider and API keys.',
          icon: 'tabler:robot',
          onClick: openAiSettings,
        },
      ],
    },
  ]

  return (
    <>
      <LayoutPage title="Settings" width={700}>
        <Stack p="md" gap="lg">
          {/* ++ MODIFIED: Appearance Card updated to include an icon. */}
          <Card withBorder radius="md">
            <Stack gap="xs">
              <Title order={4}>Appearance</Title>
              <Text size="sm" c="dimmed">
                Customize the visual look of the extension.
              </Text>
              <Divider my="xs" />
              <Group justify="space-between" p="md">
                <Group>
                  <ThemeIcon
                    variant="light"
                    size={rem(42)}
                    radius="md"
                    color="teal"
                  >
                    <Icon icon="tabler:palette" fontSize={rem(24)} />
                  </ThemeIcon>
                  <Stack gap={0}>
                    <Text fw={500}>Dark Mode</Text>
                    <Text size="sm" c="dimmed">
                      Switch between light and dark themes.
                    </Text>
                  </Stack>
                </Group>
                <Switch
                  checked={scheme === 'dark'}
                  onChange={toggleColorScheme}
                  size="lg"
                  onLabel={<Icon icon="tabler:moon" />}
                  offLabel={<Icon icon="tabler:sun" />}
                />
              </Group>
            </Stack>
          </Card>

          {settingCategories.map((category) => (
            <Card withBorder radius="md" key={category.category}>
              <Stack gap="xs">
                <Title order={4}>{category.category}</Title>
                <Text size="sm" c="dimmed">
                  {category.description}
                </Text>
                <Divider my="xs" />
                <Stack gap={0}>
                  {category.items.map((item) => (
                    <SettingsListItem
                      key={item.label}
                      icon={item.icon}
                      label={item.label}
                      description={item.description}
                      onClick={item.onClick}
                    />
                  ))}
                </Stack>
              </Stack>
            </Card>
          ))}
          {/* ... other settings cards like "Data & Storage" and "Danger Zone" will render here */}
        </Stack>
      </LayoutPage>

      {/* Modals for settings */}
      <ModalAiSettings opened={aiSettingsOpened} onClose={closeAiSettings} />
      <ModalBackupRestore
        opened={backupRestoreOpened}
        onClose={closeBackupRestore}
      />
      <ModalManageLabels
        opened={manageLabelsOpened}
        onClose={closeManageLabels}
      />
      <ModalExportSettings
        opened={exportSettingsOpened}
        onClose={closeExportSettings}
      />
      <ModalCustomField
        opened={manageCustomFieldsOpened}
        onClose={closeManageCustomFields}
      />
    </>
  )
}

export default PageSettings
