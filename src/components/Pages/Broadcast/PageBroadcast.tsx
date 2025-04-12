import LayoutPage from '@/components/Layout/LayoutPage'
import { Box, Tabs, Text } from '@mantine/core'
import React, { useState } from 'react'
import TabContact from './Tab/TabContact'
import TabGroup from './Tab/TabGroup'
import TabHistory from './Tab/TabHistory'
import TabMemberGroup from './Tab/TabMemberGroup'
import TabSegmentation from './Tab/TabSegmentation'
import TabTemplate from './Tab/TabTemplate'

const Tab = {
  CONTACT: 'CONTACT',
  GROUP: 'GROUP',
  MEMBER_GROUP: 'MEMBER_GROUP',
  TEMPLATE: 'TEMPLATE',
  SEGMENTATION: 'SEGMENTATION',
  HISTORY: 'HISTORY',
}

const PageBroadcast: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string | null>(Tab.CONTACT)
  return (
    <LayoutPage p={0}>
      <Tabs
        variant="default"
        radius={0}
        value={activeTab}
        onChange={setActiveTab}
      >
        <Tabs.List grow>
          <Tabs.Tab value={Tab.CONTACT}>
            <Text fw={500}>Contact</Text>
          </Tabs.Tab>
          <Tabs.Tab value={Tab.GROUP}>
            <Text fw={500}>Group</Text>
          </Tabs.Tab>
          <Tabs.Tab value={Tab.MEMBER_GROUP}>
            <Text fw={500}>Member</Text>
          </Tabs.Tab>
          <Tabs.Tab value={Tab.HISTORY}>
            <Text fw={500}>History</Text>
          </Tabs.Tab>
          <Tabs.Tab value={Tab.TEMPLATE}>
            <Text fw={500}>Templates</Text>
          </Tabs.Tab>
          <Tabs.Tab value={Tab.SEGMENTATION}>
            <Text fw={500}>Segmentations</Text>
          </Tabs.Tab>
        </Tabs.List>
        <Box p={'sm'}>
          <Tabs.Panel value={Tab.CONTACT}>
            <TabContact />
          </Tabs.Panel>

          <Tabs.Panel value={Tab.GROUP}>
            <TabGroup />
          </Tabs.Panel>
          <Tabs.Panel value={Tab.MEMBER_GROUP}>
            <TabMemberGroup />
          </Tabs.Panel>
          <Tabs.Panel value={Tab.HISTORY}>
            <TabHistory />
          </Tabs.Panel>
          <Tabs.Panel value={Tab.TEMPLATE}>
            <TabTemplate />
          </Tabs.Panel>
          <Tabs.Panel value={Tab.SEGMENTATION}>
            <TabSegmentation />
          </Tabs.Panel>
        </Box>
      </Tabs>
    </LayoutPage>
  )
}

export default PageBroadcast
