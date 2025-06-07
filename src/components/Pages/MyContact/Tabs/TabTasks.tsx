// src/components/Pages/MyContact/Tabs/TabTasks.tsx

import type { Contact, ContactTask } from '@/libs/db'
import ContactTaskModel from '@/models/ContactTaskModel'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Card,
  Checkbox,
  Group,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { useForm } from '@mantine/form'
import dayjs from 'dayjs'
import { useLiveQuery } from 'dexie-react-hooks'
import React from 'react'

interface Props {
  contactInfo: Contact
}

const TabTasks: React.FC<Props> = ({ contactInfo }) => {
  const tasks = useLiveQuery(
    () =>
      contactInfo?.id ? ContactTaskModel.getByContactId(contactInfo.id) : [],
    [contactInfo],
  )

  const form = useForm({
    initialValues: {
      title: '',
      dueDate: null as Date | null,
    },
    validate: {
      title: (value) => (value.trim() ? null : 'Task title cannot be empty'),
    },
  })

  const handleSubmit = async (values: {
    title: string
    dueDate: Date | null
  }) => {
    if (contactInfo?.id) {
      await ContactTaskModel.add(contactInfo.id, values.title, values.dueDate)
      form.reset()
    }
  }

  const handleToggleComplete = async (task: ContactTask) => {
    await ContactTaskModel.update(task.id, { isCompleted: !task.isCompleted })
  }

  const handleDelete = async (taskId: number) => {
    if (confirm('Are you sure you want to delete this task?')) {
      await ContactTaskModel.deleteTask(taskId)
    }
  }

  return (
    <Stack p="md" gap="xl">
      <Card withBorder p="md" radius="md">
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack>
            <Text fw={500}>New Task</Text>
            <TextInput
              placeholder="e.g., Follow up via phone"
              {...form.getInputProps('title')}
            />
            <DatePickerInput
              placeholder="Select due date (optional)"
              valueFormat="DD MMM YYYY"
              {...form.getInputProps('dueDate')}
            />
            <Group justify="flex-end">
              <Button type="submit">Add Task</Button>
            </Group>
          </Stack>
        </form>
      </Card>

      <Stack mt="lg">
        {tasks?.map((task) => (
          <Card
            withBorder
            key={task.id}
            p="xs"
            radius="md"
            opacity={task.isCompleted ? 0.6 : 1}
          >
            <Group justify="space-between">
              <Group>
                <Checkbox
                  checked={task.isCompleted}
                  onChange={() => handleToggleComplete(task)}
                  size="md"
                />
                <Stack gap={0}>
                  <Text
                    size="sm"
                    td={task.isCompleted ? 'line-through' : 'none'}
                  >
                    {task.title}
                  </Text>
                  {task.dueDate && (
                    <Text size="xs" c="dimmed">
                      Due date: {dayjs(task.dueDate).format('DD MMM YYYY')}
                    </Text>
                  )}
                </Stack>
              </Group>
              <Tooltip label="Delete Task">
                <ActionIcon
                  variant="subtle"
                  color="red"
                  onClick={() => handleDelete(task.id)}
                >
                  <Icon icon="tabler:trash" />
                </ActionIcon>
              </Tooltip>
            </Group>
          </Card>
        ))}
      </Stack>
    </Stack>
  )
}

export default TabTasks
