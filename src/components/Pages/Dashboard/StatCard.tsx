// src/components/Pages/Dashboard/StatCard.tsx
import { Icon } from '@iconify/react'
import { Card, Group, Text, ThemeIcon, Title } from '@mantine/core'
import React from 'react'

// ++ ADDED: A reusable component for displaying a single statistic on the dashboard.
interface Props {
  title: string
  value: number | string
  icon: string
  color: string
}

const StatCard: React.FC<Props> = ({ title, value, icon, color }) => {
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
        </div>
      </Group>
    </Card>
  )
}

export default StatCard
