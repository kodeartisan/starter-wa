// src/components/Pages/MyContact/Tabs/TabNotes.tsx

import type { Contact } from '@/libs/db'
import ContactNoteModel from '@/models/ContactNoteModel'
import { Icon } from '@iconify/react'
import { Button, Stack, Text, Textarea, Timeline } from '@mantine/core'
import { useForm } from '@mantine/form'
import dayjs from 'dayjs'
import { useLiveQuery } from 'dexie-react-hooks'
import React from 'react'

interface Props {
  contactInfo: Contact
}

const TabNotes: React.FC<Props> = ({ contactInfo }) => {
  const notes = useLiveQuery(
    () =>
      contactInfo?.id ? ContactNoteModel.getByContactId(contactInfo.id) : [],
    [contactInfo],
  )

  const form = useForm({
    initialValues: {
      content: '',
    },
    validate: {
      content: (value) =>
        value.trim() ? null : 'Note content cannot be empty',
    },
  })

  const handleSubmit = async (values: { content: string }) => {
    if (contactInfo?.id) {
      await ContactNoteModel.add(contactInfo.id, values.content)
      form.reset()
    }
  }

  return (
    <Stack p="md" gap="xl">
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack>
          <Textarea
            label="Add New Note"
            placeholder="Write interaction notes here..."
            minRows={3}
            autosize
            {...form.getInputProps('content')}
          />
          <Button type="submit" size="xs" miw={150} w="fit-content" ml="auto">
            Save Note
          </Button>
        </Stack>
      </form>

      <Timeline active={-1} bulletSize={24} lineWidth={2}>
        {notes?.map((note) => (
          <Timeline.Item
            key={note.id}
            bullet={<Icon icon="tabler:note" fontSize={14} />}
            title={
              <Text c="dimmed" size="xs">
                {dayjs(note.createdAt).format('DD MMM YYYY, HH:mm')}
              </Text>
            }
          >
            <Text size="sm" mt={4} style={{ whiteSpace: 'pre-wrap' }}>
              {note.content}
            </Text>
          </Timeline.Item>
        ))}
      </Timeline>
    </Stack>
  )
}

export default TabNotes
