// src/components/Pages/Settings/FeatureControlsCard.tsx
import { Setting } from '@/constants'
import { Icon } from '@iconify/react'
import { Group, rem, Stack, Switch, Text, ThemeIcon } from '@mantine/core'
import { useStorage } from '@plasmohq/storage/hook'
import React from 'react'
import SettingsCard from './SettingsCard'

/**
 * @component FeatureControlsCard
 * @description A settings card for globally enabling or disabling major features, like the chatbot engine.
 * This component is created to house feature toggles in the main settings page.
 */
const FeatureControlsCard: React.FC = () => {
  // This hook connects the switch to the browser's storage, ensuring the setting is persistent.
  const [chatbotEnabled, setChatbotEnabled] = useStorage(
    Setting.CHATBOT_ENABLED,
    true,
  )

  return (
    <SettingsCard
      title="Feature Controls"
      description="Globally enable or disable core features of the extension."
    >
      <Group justify="space-between" p="md">
        <Group>
          <ThemeIcon variant="light" size={rem(42)} radius="md" color="grape">
            <Icon icon="tabler:robot" fontSize={rem(24)} />
          </ThemeIcon>
          <Stack gap={0}>
            <Text fw={500}>Chatbot</Text>
            <Text size="sm" c="dimmed">
              Turn all automated replies on or off.
            </Text>
          </Stack>
        </Group>
        <Switch
          aria-label="Toggle Chatbot Engine"
          checked={chatbotEnabled}
          onChange={(event) => setChatbotEnabled(event.currentTarget.checked)}
          size="lg"
        />
      </Group>
    </SettingsCard>
  )
}

export default FeatureControlsCard
