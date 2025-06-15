// src/components/Pages/Dashboard/PageDashboard.tsx

// ++ ADDED: Imports for the new components and hooks.

// -- The rest of the original imports remain unchanged.
import LayoutPage from '@/components/Layout/LayoutPage'
import { Status } from '@/constants'
import useLicense from '@/hooks/useLicense'
import db from '@/libs/db'
import { useAppStore } from '@/stores/app'
import { Center, Loader, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { useLiveQuery } from 'dexie-react-hooks'
import React from 'react'
import { When } from 'react-if'
import QuickActions from './QuickActions'
import StatCard from './StatCard'
import UpgradeBanner from './UpgradeBanner'

interface PageDashboardProps {
  onNavigate: (page: string | null) => void
}

const PageDashboard: React.FC<PageDashboardProps> = ({ onNavigate }) => {
  const { profile } = useAppStore()

  // ++ ADDED: useLicense hook to check if the user is on the free plan.
  const license = useLicense()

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
        {/* ++ ADDED: Conditionally render the Upgrade Banner for free users. */}
        <When condition={license.isFree()}>
          <UpgradeBanner />
        </When>

        {/* The existing QuickActions component */}
        <QuickActions onNavigate={onNavigate} />

        {/* The grid of statistics, now with contextual nudges and the feature comparison card. */}
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
          <StatCard
            title="Total Contacts"
            value={summaryData.totalContacts}
            icon="tabler:users"
            color="blue"
            // ++ MODIFIED: Add a contextual upgrade nudge for free users.
            upgradeNudge={
              license.isFree()
                ? 'Import & Manage Unlimited Contacts'
                : undefined
            }
          />
          <StatCard
            title="Active Chatbots"
            value={summaryData.activeChatbots}
            icon="tabler:robot"
            color="grape"
            upgradeNudge={
              license.isFree() ? 'Create Unlimited Chatbot Rules' : undefined
            }
          />
          <StatCard
            title="Pending Broadcasts"
            value={summaryData.pendingBroadcasts}
            icon="tabler:broadcast"
            color="orange"
            // ++ MODIFIED: Add a contextual upgrade nudge for free users.
            upgradeNudge={
              license.isFree() ? 'Send Images, Videos & Files' : undefined
            }
          />
          <StatCard
            title="Scheduled Statuses"
            value={summaryData.scheduledStatuses}
            icon="tabler:calendar-time"
            color="teal"
            // ++ MODIFIED: Add a contextual upgrade nudge for free users.
            upgradeNudge={
              license.isFree() ? 'Schedule Unlimited Statuses' : undefined
            }
          />
        </SimpleGrid>
      </Stack>
    </LayoutPage>
  )
}

export default PageDashboard
