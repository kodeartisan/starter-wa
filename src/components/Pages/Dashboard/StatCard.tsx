// src/components/Pages/Dashboard/StatCard.tsx

// ++ ADDED: Import `showModalUpgrade` utility and `UnstyledButton` from Mantine.
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  Card,
  Group,
  Text,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import React from 'react'

// ++ MODIFIED: Added `upgradeNudge` to the component's props interface.
// This prop will contain the contextual text to encourage an upgrade.
interface Props {
  title: string
  value: number | string
  icon: string
  color: string
  upgradeNudge?: string // This is the new optional prop.
}

const StatCard: React.FC<Props> = ({
  title,
  value,
  icon,
  color,
  upgradeNudge,
}) => {
  return (
    <Card withBorder radius="md" p="md">
      <Group wrap="nowrap">
        <ThemeIcon color={color} variant="light" size={50} radius="md">
          <Icon icon={icon} fontSize={28} />
        </ThemeIcon>
        <div>
          <Text c="dimmed" size="xs" tt="uppercase" fw={700}>
            {title}
          </Text>
          <Title order={3}>{value}</Title>

          {/* ++ ADDED: Conditional rendering for the upgrade nudge. */}
          {/* This block will only render if the `upgradeNudge` prop is provided. */}
          {upgradeNudge && (
            <UnstyledButton
              onClick={showModalUpgrade}
              style={{ textDecoration: 'none' }}
            >
              <Text
                size="xs"
                c="teal"
                fw={500}
                mt={4}
                style={{ cursor: 'pointer' }}
              >
                <Icon
                  icon="tabler:arrow-up-right-circle"
                  style={{ verticalAlign: 'middle', marginRight: '4px' }}
                />
                {upgradeNudge}
              </Text>
            </UnstyledButton>
          )}
          {/* -- END OF ADDED CODE -- */}
        </div>
      </Group>
    </Card>
  )
}

export default StatCard
