// src/components/Pages/Export/PageExport.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import { Icon } from '@iconify/react'
import { Box, Card, Group, rem, Stack, Tabs, Text, Title } from '@mantine/core'
import React, { useState } from 'react'
import TabChat from './Tab/TabChat'
import TabContact from './Tab/TabContact'
import TabGroup from './Tab/TabGroup'

// -- REMOVED: The import for TabSetting is no longer needed.
// import TabSetting from './Tab/TabSetting'

// -- MODIFIED: The TABS constant no longer includes the "Settings" tab.
// It has been moved to a modal in the main settings page.
const TABS = [
  {
    value: 'CONTACT',
    label: 'Contacts',
    icon: 'tabler:address-book',
    description: 'Export individual contacts from your WhatsApp.',
    component: <TabContact />,
  },
  {
    value: 'CHAT',
    label: 'Chats',
    icon: 'tabler:message-circle',
    description: 'Export a list of your chat sessions.',
    component: <TabChat />,
  },
  {
    value: 'GROUP',
    label: 'Group Members',
    icon: 'tabler:users-group',
    description: 'Export members from specific groups.',
    component: <TabGroup />,
  },
]

const PageExport: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string | null>(TABS[0].value)

  return (
    <LayoutPage title="Export Contacts" width={700}>
      <Stack>
        {/* Tabs for different export types */}
        <Tabs
          value={activeTab}
          onChange={setActiveTab}
          variant="pills"
          radius="md"
        >
          <Tabs.List grow>
            {TABS.map((tab) => (
              <Tabs.Tab
                key={tab.value}
                value={tab.value}
                leftSection={<Icon icon={tab.icon} fontSize={22} />}
              >
                <Text fw={500}>{tab.label}</Text>
              </Tabs.Tab>
            ))}
          </Tabs.List>

          {/* Tab Panels */}
          {TABS.map((tab) => (
            <Tabs.Panel key={tab.value} value={tab.value} pt="lg">
              <Card withBorder p="xl" radius="md">
                <Stack>
                  <Group>
                    <Icon
                      icon={tab.icon}
                      style={{
                        width: rem(28),
                        height: rem(28),
                        color: 'var(--mantine-color-teal-6)',
                      }}
                    />
                    <Stack gap={0}>
                      <Title order={4}>{tab.label}</Title>
                      <Text c="dimmed" size="sm">
                        {tab.description}
                      </Text>
                    </Stack>
                  </Group>
                  <Box mt="md">{tab.component}</Box>
                </Stack>
              </Card>
            </Tabs.Panel>
          ))}
        </Tabs>
      </Stack>
    </LayoutPage>
  )
}

export default PageExport
