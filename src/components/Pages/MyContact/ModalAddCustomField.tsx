import Modal from '@/components/Modal/Modal'
import CustomFieldModel from '@/models/CustomFieldModel'
import { Button, Group, Select, Stack, Text, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import React from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: () => void
}

const ModalAddCustomField: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
}) => {
  const form = useForm({
    initialValues: {
      fieldName: '',
      fieldType: 'text',
    },
    validate: {
      fieldName: (value) => (value ? null : 'Field name is required'),
    },
  })

  const handleSubmit = async () => {
    if (form.validate().hasErrors) return
    await CustomFieldModel.add(form.values.fieldName, form.values.fieldType)
    onSubmit()
    onClose()
    form.reset()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack>
        <Text fw={500}>Add Custom Field</Text>
        <TextInput
          label="Name"
          placeholder="Enter field name"
          {...form.getInputProps('fieldName')}
        />
        <Select
          label="Type"
          data={[{ label: 'Text', value: 'text' }]}
          {...form.getInputProps('fieldType')}
        />
        <Group align="end" justify="end">
          <Button onClick={handleSubmit}>Submit</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalAddCustomField
