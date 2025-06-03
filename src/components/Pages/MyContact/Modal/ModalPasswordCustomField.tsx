import Modal from '@/components/Modal/Modal'
import CustomFieldModel from '@/models/CustomFieldModel'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import React from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: () => void
}

const ModalPasswordCustomField: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
}) => {
  const form = useForm({
    initialValues: {
      fieldName: '',
    },
    validate: {
      fieldName: (value) => (value ? null : 'Field name is required'),
    },
  })

  const handleSubmit = async () => {
    if (form.validate().hasErrors) return
    await CustomFieldModel.add(form.values.fieldName, 'password') // Menggunakan tipe 'password'
    onSubmit()
    onClose()
    form.reset()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>Create Password Field</Title>
          </Center>
          <TextInput
            label="Name"
            placeholder="Enter field name"
            required
            {...form.getInputProps('fieldName')}
          />
        </Stack>
        <Group align="end" justify="end" mt="md">
          <Button onClick={handleSubmit}>Submit</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalPasswordCustomField
