// src/components/Pages/Settings/AppearanceCard.tsx
import { Setting } from '@/constants'
import { Icon } from '@iconify/react'
import { Group, rem, Stack, Switch, Text, ThemeIcon } from '@mantine/core'
import { useStorage } from '@plasmohq/storage/hook'
import React from 'react'
import SettingsCard from './SettingsCard'

/**
 * @component AppearanceCard
 * @description A settings card for managing the application's appearance, such as dark mode.
 * Extracted from PageSettings.
 */
const AppearanceCard: React.FC = () => {
  const [scheme, setScheme] = useStorage(Setting.COLOR_SCHEME, 'light')

  const toggleColorScheme = () => {
    setScheme(scheme === 'dark' ? 'light' : 'dark')
  }

  return (
    <SettingsCard
      title="Appearance"
      description="Customize the visual look of the extension."
    >
      <Group justify="space-between" p="md">
        <Group>
          <ThemeIcon variant="light" size={rem(42)} radius="md" color="teal">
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
    </SettingsCard>
  )
}

export default AppearanceCard
