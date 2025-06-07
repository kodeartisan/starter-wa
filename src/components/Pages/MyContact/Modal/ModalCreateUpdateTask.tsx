// src/components/Pages/MyContact/Modal/ModalCreateUpdateTask.tsx
import Modal from '@/components/Modal/Modal'
import type { Contact, ContactTask } from '@/libs/db'
import ContactTaskModel from '@/models/ContactTaskModel'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { useForm } from '@mantine/form'
import React, { useEffect } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  contactInfo: Contact
  data?: ContactTask | null
}

const ModalCreateUpdateTask: React.FC<Props> = ({
  opened,
  onClose,
  contactInfo,
  data = null,
}) => {
  const form = useForm({
    initialValues: {
      title: '',
      dueDate: null as Date | null,
    },
    validate: {
      title: (value) => (value.trim() ? null : 'Task title cannot be empty'),
    },
  })

  useEffect(() => {
    if (data) {
      form.setValues({
        title: data.title,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      })
    } else {
      form.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, opened])

  const handleSubmit = async (values: {
    title: string
    dueDate: Date | null
  }) => {
    if (contactInfo?.id) {
      if (data && data.id) {
        // Update existing task
        await ContactTaskModel.update(data.id, {
          title: values.title,
          dueDate: values.dueDate,
        })
      } else {
        // Add new task
        await ContactTaskModel.add(contactInfo.id, values.title, values.dueDate)
      }
      form.reset()
      onClose()
    }
  }

  const handleClose = () => {
    form.reset()
    onClose()
  }

  return (
    <Modal opened={opened} onClose={handleClose} w={500} withCloseButton>
      <Stack>
        <Center>
          <Title order={3}>{data ? 'Edit Task' : 'Create Task'}</Title>
        </Center>
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack>
            <TextInput
              label="Task Title"
              placeholder="e.g., Follow up via phone"
              required
              {...form.getInputProps('title')}
            />
            <DatePickerInput
              label="Due Date (Optional)"
              placeholder="Select due date"
              valueFormat="DD MMM YYYY"
              {...form.getInputProps('dueDate')}
            />
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit">{data ? 'Update Task' : 'Add Task'}</Button>
            </Group>
          </Stack>
        </form>
      </Stack>
    </Modal>
  )
}

export default ModalCreateUpdateTask
