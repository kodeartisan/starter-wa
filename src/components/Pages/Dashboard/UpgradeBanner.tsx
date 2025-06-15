// src/components/Pages/Dashboard/UpgradeBanner.tsx

import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import { Button, Card, Group, Text, Title } from '@mantine/core'
import React from 'react'

/**
 * @component UpgradeBanner
 * @description A high-visibility banner to encourage free users to upgrade.
 * It features a strong call-to-action that opens the upgrade modal.
 */
const UpgradeBanner: React.FC = () => {
  return (
    <Card
      withBorder
      radius="md"
      p="lg"
      style={{ backgroundColor: 'var(--mantine-color-teal-light)' }}
    >
      <Group justify="space-between" wrap="nowrap">
        <Group>
          <Icon
            icon="tabler:rocket"
            fontSize={48}
            color="var(--mantine-color-teal-7)"
          />
          <div>
            <Title order={3}>Unlock Your Full Potential</Title>
            <Text size="sm" c="dimmed">
              Upgrade to Pro for unlimited features.
            </Text>
          </div>
        </Group>
        <Button
          onClick={showModalUpgrade}
          color="teal"
          size="sm"
          leftSection={<Icon icon="tabler:crown" fontSize={18} />}
        >
          Upgrade Now
        </Button>
      </Group>
    </Card>
  )
}

export default UpgradeBanner
