// src/components/Label/ModalCreateUpdateLabel.tsx

import Modal from '@/components/Modal/Modal'
import type { Label } from '@/libs/db'
import db from '@/libs/db'
// ++ ADDED: Import the new toast utility.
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
  }, [data, opened])

  const handleSubmit = async () => {
    if (form.validate().hasErrors) {
      return
    }

    const { name, group, color } = form.values

    const payload = {
      label: name,
      value: name,
      group,
      color,
    }

    try {
      if (data && data.id) {
        await db.labels.update(data.id, payload)
      } else {
        await db.labels.add({
          ...payload,
          show: 1,
          custom: 1,
          numbers: [],
        })
      }
      form.reset()
      onClose()
    } catch (error) {
      console.error('Failed to save label:', error)
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.error('An error occurred while saving the label.')
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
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
          <Button onClick={handleSubmit}>
            {' '}
            {data ? 'Save Changes' : 'Submit'}{' '}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalCreateUpdateLabel
