// src/components/Pages/MyContact/Modal/ModalCurrencyCustomField.tsx
import Modal from '@/components/Modal/Modal'
import CustomFieldModel from '@/models/CustomFieldModel'
import {
  Button,
  Center,
  Group,
  NumberInput,
  Select,
  Stack,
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

const ModalCurrencyCustomField: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
}) => {
  const form = useForm({
    initialValues: {
      name: '',
      description: '',
      min: undefined as number | undefined,
      max: undefined as number | undefined,
      currencySymbol: '$',
      separator: ',',
    },
    validate: {
      name: (value) => (value ? null : 'Name is required'),
      min: (value, values) =>
        values.max !== undefined && value !== undefined && value >= values.max
          ? 'Min must be less than max'
          : null,
    },
  })

  // Handles the form submission to create a new currency custom field
  const handleSubmit = async () => {
    if (form.validate().hasErrors) return

    // Package all currency-specific settings into a config object
    const config = {
      description: form.values.description,
      min: form.values.min,
      max: form.values.max,
      currencySymbol: form.values.currencySymbol,
      separator: form.values.separator,
    }

    await CustomFieldModel.add(form.values.name, 'currency', config)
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
          <TextInput
            label="Description"
            placeholder="e.g., The total value of the sales deal"
            {...form.getInputProps('description')}
          />
          <Group grow>
            <NumberInput
              label="Minimum Value"
              placeholder="e.g., 0"
              {...form.getInputProps('min')}
            />
            <NumberInput
              label="Maximum Value"
              placeholder="e.g., 1000000"
              {...form.getInputProps('max')}
            />
          </Group>
          <Group grow>
            <TextInput
              label="Currency Symbol"
              placeholder="e.g., $"
              {...form.getInputProps('currencySymbol')}
            />
            <Select
              label="Thousands Separator"
              data={[
                { label: 'Comma (,)', value: ',' },
                { label: 'Period (.)', value: '.' },
                { label: 'Space ( )', value: ' ' },
              ]}
              {...form.getInputProps('separator')}
            />
          </Group>
        </Stack>
        <Group align="end" justify="end" mt="md">
          <Button onClick={handleSubmit}>Submit</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalCurrencyCustomField
