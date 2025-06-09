// src/components/Pages/MyContact/Modal/ModalCurrencyCustomField.tsx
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

const ModalCurrencyCustomField: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
}) => {
  const form = useForm({
    initialValues: {
      name: '',
    },
    validate: {
      name: (value) => (value ? null : 'Name is required'),
    },
  })

  // Handles the form submission to create a new currency custom field
  const handleSubmit = async () => {
    if (form.validate().hasErrors) return
    await CustomFieldModel.add(form.values.name, 'currency')
    onSubmit()
    onClose()
    form.reset()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>Create Currency Field</Title>
          </Center>
          <TextInput
            label="Name"
            required
            placeholder="e.g., Deal Value"
            {...form.getInputProps('name')}
          />
        </Stack>
        <Group align="end" justify="end">
          <Button onClick={handleSubmit}>Submit</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalCurrencyCustomField
