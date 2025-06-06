import Modal from '@/components/Modal/Modal'
import wa from '@/libs/wa'
import { Icon } from '@iconify/react'
import { Button, Group, Stack, Text, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React, { useState } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
}

const defaultValues = {
  number: '',
}

const ModalDirectChat: React.FC<Props> = ({ opened, onClose }) => {
  const form = useForm({
    initialValues: defaultValues,
    validate: {
      number: (value) =>
        _.isEmpty(value) ? 'The phone number is required.' : null,
    },
  })

  const [loading, setLoading] = useState<boolean>(false)

  const handleSubmit = async () => {
    if (form.validate().hasErrors) {
      return
    }
    setLoading(true)
    try {
      const number = `${form.values.number}@c.us`
      const isExist = await wa.contact.isExist(number)

      if (!isExist) {
        form.setFieldError(
          'number',
          'This number is not registered on WhatsApp.',
        )
        return
      }

      await wa.chat.openChatBottom(number)
      handleOnClose() // Close and reset on success
    } catch (error) {
      console.error('Failed to open chat:', error)
      form.setFieldError('number', 'An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleOnClose = () => {
    form.reset()
    onClose()
  }

  return (
    <Modal
      opened={opened}
      onClose={handleOnClose}
      w={500}
      withCloseButton
      centered
      p="xl"
    >
      <Stack gap="lg">
        {/* Header Section */}
        <Stack align="center" gap={4}>
          <Icon
            icon="tabler:message-circle-plus"
            fontSize={48}
            color="var(--mantine-color-teal-6)"
          />
          <Title order={3} ta="center">
            Direct Chat
          </Title>
          <Text c="dimmed" size="sm" ta="center">
            Start a conversation without saving the number to your contacts.
          </Text>
        </Stack>

        {/* Input Section */}
        <TextInput
          label="WhatsApp Number"
          placeholder="e.g., 6281234567890"
          description="Enter the number with country code, without '+' or spaces."
          required
          leftSection={<Icon icon="tabler:phone" fontSize={18} />}
          {...form.getInputProps('number')}
        />

        {/* Action Button */}
        <Group justify="flex-end" mt="md">
          <Button
            loading={loading}
            onClick={handleSubmit}
            fullWidth
            size="md"
            leftSection={<Icon icon="tabler:brand-whatsapp" fontSize={20} />}
          >
            Chat Now
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalDirectChat
