// src/components/Pages/Settings/SettingsCard.tsx
import { Card, Divider, Stack, Text, Title } from '@mantine/core'
import React from 'react'

interface Props {
  title: string
  description: string
  children: React.ReactNode
}

/**
 * @component SettingsCard
 * @description A reusable wrapper component for sections on the Settings page.
 * It provides a consistent layout with a title, description, and divider.
 */
const SettingsCard: React.FC<Props> = ({ title, description, children }) => {
  return (
    <Card withBorder radius="md">
      <Stack gap="xs">
        <Title order={4}>{title}</Title>
        <Text size="sm" c="dimmed">
          {description}
        </Text>
        <Divider my="xs" />
        {children}
      </Stack>
    </Card>
  )
}

export default SettingsCard
