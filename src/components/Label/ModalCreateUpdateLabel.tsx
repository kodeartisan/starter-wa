import Modal from '@/components/Modal/Modal'
import type { Label } from '@/libs/db'
import db from '@/libs/db'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React from 'react'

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
    },
    validate: {
      // Replaced yupResolver
      name: (value) => {
        if (_.isEmpty(value)) {
          return 'Required'
        }
        if (value.length > 12) {
          return 'Max 12 characters'
        }
        return null
      },
    },
  })

  const handleSubmit = async () => {
    if (form.validate().hasErrors) {
      return
    }
    const { name } = form.values
    await db.labels.add({
      label: name,
      value: name,
      show: 1,
      custom: 1,
      numbers: [],
    })
    form.reset()
    onClose()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>{data ? 'Edit' : 'Create'} Label</Title>
          </Center>
          <TextInput label="Name" required {...form.getInputProps('name')} />
        </Stack>
        <Group align="end" justify="end">
          <Button onClick={handleSubmit}>Submit</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalCreateUpdateLabel
