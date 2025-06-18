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
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import dayjs from 'dayjs'
import { useLiveQuery } from 'dexie-react-hooks'
import React, { useState } from 'react'
import ModalCreateUpdateTask from '../Modal/ModalCreateUpdateTask' // Import the new modal

interface Props {
  contactInfo: Contact
}

const TabTasks: React.FC<Props> = ({ contactInfo }) => {
  const [showModal, modalHandlers] = useDisclosure(false)
  const [editingTask, setEditingTask] = useState<ContactTask | null>(null)

  const tasks = useLiveQuery(
    () =>
      contactInfo?.id ? ContactTaskModel.getByContactId(contactInfo.id) : [],
    [contactInfo],
  )

  const handleOpenCreateModal = () => {
    setEditingTask(null)
    modalHandlers.open()
  }

  const handleOpenEditModal = (task: ContactTask) => {
    setEditingTask(task)
    modalHandlers.open()
  }

  // MODIFIED: This function now sends a number (1 for true, 0 for false) to the update method.
  const handleToggleComplete = async (task: ContactTask) => {
    // The `isCompleted` property is a number (0 or 1), so `!task.isCompleted` correctly toggles it
    // between `true` (from !0) and `false` (from !1). We then convert this boolean back to a number.
    await ContactTaskModel.update(task.id, {
      isCompleted: !task.isCompleted ? 1 : 0,
    })
  }

  const handleDelete = async (taskId: number) => {
    if (confirm('Are you sure you want to delete this task?')) {
      await ContactTaskModel.deleteTask(taskId)
    }
  }

  return (
    <>
      <Stack p="md">
        <Group justify="flex-end">
          <Button
            size="xs"
            onClick={handleOpenCreateModal}
            leftSection={<Icon icon="tabler:plus" />}
          >
            Add Task
          </Button>
        </Group>
        <Stack>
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
                  {/* MODIFIED: The `checked` prop now uses `!!` to cast the numeric `isCompleted` value (0 or 1) to a boolean. */}
                  <Checkbox
                    checked={!!task.isCompleted}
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
                <Group gap={4}>
                  <Tooltip label="Edit Task">
                    <ActionIcon
                      variant="subtle"
                      color="blue"
                      onClick={() => handleOpenEditModal(task)}
                    >
                      <Icon icon="tabler:edit" />
                    </ActionIcon>
                  </Tooltip>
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
              </Group>
            </Card>
          ))}
        </Stack>
      </Stack>
      <ModalCreateUpdateTask
        opened={showModal}
        onClose={modalHandlers.close}
        contactInfo={contactInfo}
        data={editingTask}
      />
    </>
  )
}

export default TabTasks
