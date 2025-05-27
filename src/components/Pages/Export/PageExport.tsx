import LayoutPage from '@/components/Layout/LayoutPage'
import { Icon } from '@iconify/react'
import { Box, Tabs, Text } from '@mantine/core'
import React, { useState } from 'react'
import TabChat from './Tab/TabChat'
import TabContact from './Tab/TabContact'
import TabGroup from './Tab/TabGroup'
import TabSetting from './Tab/TabSetting'

const Tab = {
  CONTACT: 'CONTACT',
  CHAT: 'CHAT',
  GROUP: 'GROUP',
  SETTING: 'SETTING',
}

const PageExport: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string | null>(Tab.CONTACT)
  return (
    <LayoutPage p={0} title="Export">
      <Tabs
        variant="default"
        radius={0}
        value={activeTab}
        onChange={setActiveTab}
      >
        <Tabs.List grow>
          <Tabs.Tab
            value={Tab.CONTACT}
            leftSection={<Icon fontSize={24} icon={'tabler:address-book'} />}
          >
            <Text fw={500}>Contact</Text>
          </Tabs.Tab>
          <Tabs.Tab
            value={Tab.CHAT}
            leftSection={<Icon fontSize={24} icon={'tabler:message'} />}
          >
            <Text fw={500}>Chat</Text>
          </Tabs.Tab>
          <Tabs.Tab
            value={Tab.GROUP}
            leftSection={<Icon fontSize={24} icon={'tabler:users-group'} />}
          >
            <Text fw={500}>Group</Text>
          </Tabs.Tab>

          <Tabs.Tab
            value={Tab.SETTING}
            leftSection={<Icon fontSize={24} icon={'tabler:settings'} />}
          >
            <Text fw={500}>Settings</Text>
          </Tabs.Tab>
        </Tabs.List>
        <Box p={'sm'}>
          <Tabs.Panel value={Tab.CONTACT}>
            <TabContact />
          </Tabs.Panel>
          <Tabs.Panel value={Tab.CHAT}>
            <TabChat />
          </Tabs.Panel>
          <Tabs.Panel value={Tab.GROUP}>
            <TabGroup />
          </Tabs.Panel>
          <Tabs.Panel value={Tab.SETTING}>
            <TabSetting />
          </Tabs.Panel>
        </Box>
      </Tabs>
    </LayoutPage>
  )
}

export default PageExport
