// src/components/Label/ModalCreateUpdateLabel.tsx
import Modal from '@/components/Modal/Modal'
import type { Label } from '@/libs/db'
import db from '@/libs/db'
import toast from '@/utils/toast'
import {
  Button,
  Center,
  ColorInput,
  Group,
  Stack,
  TextInput,
  Title,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React, { useEffect } from 'react'

interface Props {
  opened: boolean
  data?: Label | null
  onClose: () => void
}

const ModalCreateUpdateLabel: React.FC<Props> = ({
  opened,
  data,
  onClose,
}: Props) => {
  const form = useForm({
    initialValues: {
      name: '',
      group: '',
      color: '#228be6',
    },
    validate: {
      name: (value) => {
        if (_.isEmpty(value)) {
          return 'Required'
        }
        if (value.length > 20) {
          return 'Max 20 characters'
        }
        return null
      },
    },
  })

  // useEffect remains the standard way to react to prop changes.
  // Extracting this to an internal function like `populateForm` would add verbosity
  // without a significant clarity gain for this use case.
  useEffect(() => {
    if (data && opened) {
      form.setValues({
        name: data.label || '',
        group: data.group || '',
        color: data.color || '#228be6',
      })
    } else {
      form.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, opened])

  // --- START REFACTOR ---

  // Separated logic for creating a new label.
  const handleCreate = async (values: typeof form.values) => {
    const payload = {
      label: values.name,
      value: values.name,
      group: values.group,
      color: values.color,
    }
    try {
      await db.labels.add({
        ...payload,
        show: 1,
        custom: 1,
        numbers: [],
      })
      onClose()
    } catch (error) {
      console.error('Failed to create label:', error)
      toast.error('An error occurred while creating the label.')
    }
  }

  // Separated logic for updating an existing label.
  const handleUpdate = async (values: typeof form.values) => {
    if (!data?.id) return
    const payload = {
      label: values.name,
      value: values.name,
      group: values.group,
      color: values.color,
    }
    try {
      await db.labels.update(data.id, payload)
      onClose()
    } catch (error) {
      console.error('Failed to update label:', error)
      toast.error('An error occurred while updating the label.')
    }
  }

  // The main submit handler now decides which function to call.
  const handleSubmit = async (values: typeof form.values) => {
    if (data && data.id) {
      await handleUpdate(values)
    } else {
      await handleCreate(values)
    }
    form.reset()
  }

  // --- END REFACTOR ---

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      {/* MODIFIED: Use form's onSubmit handler for cleaner submission */}
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack justify="space-between">
          <Stack>
            <Center>
              <Title order={3}>{data ? 'Edit' : 'Create'} Label</Title>
            </Center>
            <TextInput
              label="Name"
              required
              data-autofocus
              {...form.getInputProps('name')}
            />
            <TextInput
              label="Group (Optional)"
              placeholder="e.g., Leads, Customers"
              {...form.getInputProps('group')}
            />
            <ColorInput
              label="Color"
              placeholder="Pick a color"
              {...form.getInputProps('color')}
            />
          </Stack>
          <Group align="end" justify="end" mt="md">
            {/* MODIFIED: Button is now type="submit" */}
            <Button type="submit"> {data ? 'Save Changes' : 'Submit'} </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}

export default ModalCreateUpdateLabel
