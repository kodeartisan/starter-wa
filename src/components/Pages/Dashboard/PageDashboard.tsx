// src/components/Pages/Dashboard/PageDashboard.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import { Status } from '@/constants'
import db from '@/libs/db'
import { useAppStore } from '@/stores/app'
import { Center, Loader, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { useLiveQuery } from 'dexie-react-hooks'
import React from 'react'
// ADD THIS IMPORT for the new component.
import QuickActions from './QuickActions'
import StatCard from './StatCard'

/**
 * ADD THIS INTERFACE
 * @interface PageDashboardProps
 * @description Defines the props for the PageDashboard component.
 * @property {function} onNavigate - The navigation handler passed down from App.tsx.
 */
interface PageDashboardProps {
  onNavigate: (page: string | null) => void
}

/**
 * MODIFY THE COMPONENT SIGNATURE
 * Change the component to accept the `onNavigate` prop from its parent (App.tsx).
 */
const PageDashboard: React.FC<PageDashboardProps> = ({ onNavigate }) => {
  const { profile } = useAppStore()

  // Your existing useLiveQuery hook for summaryData remains unchanged.
  const summaryData = useLiveQuery(async () => {
    const [
      totalContacts,
      pendingBroadcasts,
      scheduledStatuses,
      activeChatbots,
    ] = await Promise.all([
      db.contacts.count(),
      db.broadcasts
        .where('status')
        .anyOf(Status.PENDING, Status.RUNNING)
        .count(),
      db.userStatuses.where({ status: Status.SCHEDULER }).count(),
      db.chatbot.where({ enabled: 1 }).count(),
    ])

    return {
      totalContacts,
      pendingBroadcasts,
      scheduledStatuses,
      activeChatbots,
    }
  }, [])

  if (!summaryData) {
    return (
      <LayoutPage title="Dashboard">
        <Center style={{ height: '100%' }}>
          <Loader />
        </Center>
      </LayoutPage>
    )
  }

  return (
    <LayoutPage title="Dashboard">
      <Stack p="md" gap="xl">
        {/* Welcome Header */}
        <Stack gap={0}>
          <Title order={2}>Welcome back, {profile?.name || 'User'}!</Title>
          <Text c="dimmed">Here's a quick overview of your workspace.</Text>
        </Stack>

        {/*
          ADD THIS COMPONENT
          Place the QuickActions component here, passing the onNavigate function to it.
          It is placed prominently near the top for easy access.
        */}
        <QuickActions onNavigate={onNavigate} />

        {/* The existing grid of statistics remains. */}
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
          <StatCard
            title="Total Contacts"
            value={summaryData.totalContacts}
            icon="tabler:users"
            color="blue"
          />
          <StatCard
            title="Active Chatbots"
            value={summaryData.activeChatbots}
            icon="tabler:robot"
            color="grape"
          />
          <StatCard
            title="Pending Broadcasts"
            value={summaryData.pendingBroadcasts}
            icon="tabler:broadcast"
            color="orange"
          />
          <StatCard
            title="Scheduled Statuses"
            value={summaryData.scheduledStatuses}
            icon="tabler:calendar-time"
            color="teal"
          />
        </SimpleGrid>
      </Stack>
    </LayoutPage>
  )
}

export default PageDashboard
