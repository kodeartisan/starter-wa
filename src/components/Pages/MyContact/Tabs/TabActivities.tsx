// src/components/Pages/MyContact/Tabs/TabActivities.tsx

import type { Contact } from '@/libs/db'
import ContactActivityModel from '@/models/ContactActivityModel'
import { Icon } from '@iconify/react'
import { Stack, Text, ThemeIcon, Timeline } from '@mantine/core'
import dayjs from 'dayjs'
import { useLiveQuery } from 'dexie-react-hooks'
import React from 'react'

interface Props {
  contactInfo: Contact
}

const TabActivities: React.FC<Props> = ({ contactInfo }) => {
  const activities = useLiveQuery(
    () =>
      contactInfo?.id
        ? ContactActivityModel.getByContactId(contactInfo.id)
        : [],
    [contactInfo],
  )

  return (
    <Stack p="md" pt="xl">
      <Timeline active={-1} bulletSize={28} lineWidth={2}>
        {activities?.map((activity) => (
          <Timeline.Item
            key={activity.id}
            bullet={
              <ThemeIcon size={22} radius="xl" variant="light">
                <Icon icon={activity.icon} fontSize={14} />
              </ThemeIcon>
            }
            title={
              <Text size="sm" fw={500}>
                {activity.type}
              </Text>
            }
          >
            <Text c="dimmed" size="xs" mt={4}>
              {dayjs(activity.createdAt).format('DD MMM YYYY, HH:mm')}
            </Text>
            <Text size="sm" mt={4}>
              {activity.description}
            </Text>
          </Timeline.Item>
        ))}
      </Timeline>
    </Stack>
  )
}

export default TabActivities
