import Modal from '@/components/Modal/Modal'
import type { Label } from '@/libs/db'
import db from '@/libs/db'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { useForm, yupResolver } from '@mantine/form'
import React from 'react'
import * as yup from 'yup'

interface Props {
  opened: boolean
  data?: Label | null
  onClose: () => void
}

const schema = yup.object().shape({
  name: yup.string().min(1, 'Required').max(12, 'Max 12 characters'),
})

const ModalCreateUpdateLabel: React.FC<Props> = ({
  opened,
  data,
  onClose,
}: Props) => {
  const form = useForm({
    initialValues: {
      name: '',
    },
    validate: yupResolver(schema),
  })

  const handleSubmit = async () => {
    if (form.validate().hasErrors) {
      return
    }
    const { name } = form.values
    await db.labels.add({
      label: name,
      value: name,
      show: true,
      custom: true,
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
