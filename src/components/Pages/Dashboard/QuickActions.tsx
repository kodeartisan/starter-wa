// src/components/Pages/Dashboard/QuickActions.tsx

import { Page } from '@/constants'
import { Icon } from '@iconify/react'
import { Button, Card, SimpleGrid, Title } from '@mantine/core'
import React from 'react'

/**
 * @interface QuickActionsProps
 * @description Defines the props for the QuickActions component.
 * @property {function} onNavigate - A function passed from the parent component (App.tsx)
 * to handle changing the active tab/page.
 */
interface QuickActionsProps {
  onNavigate: (page: string | null) => void
}

/**
 * @component QuickActions
 * @description A component that displays a set of buttons for common user actions,
 * allowing for quick navigation to different parts of the application.
 */
const QuickActions: React.FC<QuickActionsProps> = ({ onNavigate }) => {
  return (
    <Card withBorder radius="md" p="md">
      <Title order={5} mb="md">
        Quick Actions
      </Title>
      {/*
        Using SimpleGrid to ensure buttons are responsive and align neatly.
        On smaller screens (base), it will show 2 columns.
        On larger screens (sm), it will show 4 columns.
      */}
      <SimpleGrid cols={{ base: 2, sm: 4 }}>
        <Button
          leftSection={<Icon icon="tabler:broadcast" />}
          variant="light"
          onClick={() => onNavigate(Page.BROADCAST)}
        >
          Broadcast
        </Button>
        <Button
          leftSection={<Icon icon="tabler:user-plus" />}
          variant="light"
          onClick={() => onNavigate(Page.MY_CONTACT)}
        >
          Contact
        </Button>
        <Button
          leftSection={<Icon icon="tabler:message-circle-bolt" />}
          variant="light"
          onClick={() => onNavigate(Page.QUICK_REPLY)}
        >
          Quick Reply
        </Button>
        <Button
          leftSection={<Icon icon="tabler:robot" />}
          variant="light"
          onClick={() => onNavigate(Page.CHATBOT)}
        >
          Chatbot Rule
        </Button>
      </SimpleGrid>
    </Card>
  )
}

export default QuickActions
