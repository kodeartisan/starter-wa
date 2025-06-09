import Modal from '@/components/Modal/Modal'
import CustomFieldModel from '@/models/CustomFieldModel'
import {
  Button,
  Center,
  Group,
  Stack,
  TagsInput,
  TextInput,
  Title,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import React from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: () => void
}

const ModalSelectCustomField: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
}) => {
  const form = useForm({
    initialValues: {
      fieldName: '',
      fieldOptions: [] as string[],
    },
    validate: {
      fieldName: (value) => (value ? null : 'Field name is required'),
      fieldOptions: (value) =>
        value.length > 0 ? null : 'At least one option is required',
    },
  })

  const handleSubmit = async () => {
    if (form.validate().hasErrors) return

    // Pass the options array within a config object to match the new model structure
    await CustomFieldModel.add(form.values.fieldName, 'select', {
      options: form.values.fieldOptions,
    })

    onSubmit()
    onClose()
    form.reset()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>Create Select Field</Title>
          </Center>
          <TextInput
            label="Field Name"
            placeholder="Enter field name"
            required
            {...form.getInputProps('fieldName')}
          />
          <TagsInput
            label="Options"
            description="Type an option and press Enter. These will be the choices for the select field."
            placeholder="Add options"
            required
            data-testid="field-options-input"
            {...form.getInputProps('fieldOptions')}
          />
        </Stack>
        <Group align="end" justify="end" mt="md">
          <Button onClick={handleSubmit}>Submit</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalSelectCustomField
