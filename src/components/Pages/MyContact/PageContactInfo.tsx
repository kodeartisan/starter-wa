// src/components/Pages/MyContact/PageContactInfo.tsx

import LayoutPage from '@/components/Layout/LayoutPage'
import useWa from '@/hooks/useWa'
import db from '@/libs/db'
import { Icon } from '@iconify/react'
import { Loader, rem, Stack, Tabs, Text } from '@mantine/core'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React from 'react'
import TabActivities from './Tabs/TabActivities'
import TabNotes from './Tabs/TabNotes'
import TabProfile from './Tabs/TabProfile'
import TabTasks from './Tabs/TabTasks'

const PageContactInfo: React.FC = () => {
  const wa = useWa()

  const contactInfo = useLiveQuery(async () => {
    if (_.isEmpty(wa.activeChat) || !wa.activeChat.number) {
      return null
    }
    let contact = await db.contacts
      .where({ number: wa.activeChat.number })
      .first()

    if (!contact) {
      try {
        const newContactId = await db.contacts.add({
          name: wa.activeChat.name,
          number: wa.activeChat.number,
        })
        const customFields = await db.customFields.toArray()
        if (customFields.length > 0) {
          const newContactCustomFields = customFields.map((cf) => ({
            contactId: newContactId,
            customFieldId: cf.id,
            value: cf.type === 'toggle' ? false : null,
          }))
          await db.contactCustomFields.bulkAdd(newContactCustomFields)
        }
        contact = await db.contacts.get(newContactId)
      } catch (e) {
        console.error('Failed to add new contact or custom fields:', e)
        return null
      }
    }
    return contact
  }, [wa.activeChat])

  if (!contactInfo) {
    return (
      <LayoutPage title="Contact Info" width={500}>
        <Stack align="center" justify="center" h="80vh">
          <Loader />
          <Text c="dimmed">Loading contact data...</Text>
        </Stack>
      </LayoutPage>
    )
  }

  return (
    <LayoutPage title={contactInfo.name || 'Contact Info'} width={500}>
      <Tabs defaultValue="profile" variant="outline" radius="md" mt="md">
        <Tabs.List grow>
          <Tabs.Tab
            value="profile"
            leftSection={
              <Icon
                icon="tabler:user-circle"
                style={{ width: rem(16), height: rem(16) }}
              />
            }
          >
            <Text fw={500}>Profile</Text>
          </Tabs.Tab>
          <Tabs.Tab
            value="notes"
            leftSection={
              <Icon
                icon="tabler:notes"
                style={{ width: rem(16), height: rem(16) }}
              />
            }
          >
            <Text fw={500}>Notes</Text>
          </Tabs.Tab>
          <Tabs.Tab
            value="activities"
            leftSection={
              <Icon
                icon="tabler:activity"
                style={{ width: rem(16), height: rem(16) }}
              />
            }
          >
            <Text fw={500}>Activities</Text>
          </Tabs.Tab>
          <Tabs.Tab
            value="tasks"
            leftSection={
              <Icon
                icon="tabler:list-check"
                style={{ width: rem(16), height: rem(16) }}
              />
            }
          >
            <Text fw={500}>Tasks</Text>
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="profile" pt="xs">
          <TabProfile contactInfo={contactInfo} />
        </Tabs.Panel>

        <Tabs.Panel value="notes" pt="xs">
          <TabNotes contactInfo={contactInfo} />
        </Tabs.Panel>

        <Tabs.Panel value="activities" pt="xs">
          <TabActivities contactInfo={contactInfo} />
        </Tabs.Panel>

        <Tabs.Panel value="tasks" pt="xs">
          <TabTasks contactInfo={contactInfo} />
        </Tabs.Panel>
      </Tabs>
    </LayoutPage>
  )
}

export default PageContactInfo
