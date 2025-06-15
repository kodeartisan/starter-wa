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

const PageSettings: React.FC = () => {
  const [aiSettingsOpened, { open: openAiSettings, close: closeAiSettings }] =
    useDisclosure(false)

  const settingsItems = [
    {
      label: 'AI',
      icon: 'tabler:robot',
      onClick: openAiSettings,
      disabled: false,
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
                disabled={item.disabled}
              />
            ))}
          </SimpleGrid>
        </Stack>
      </LayoutPage>
      <ModalAiSettings opened={aiSettingsOpened} onClose={closeAiSettings} />
    </>
  )
}

// Reusable card component (no changes needed here)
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
          <Text fw={500} size="sm">
            {label}
          </Text>
        </Stack>
      </Card>
    </UnstyledButton>
  )
}

export default PageSettings
