import Modal from '@/components/Modal/Modal'
import wa from '@/libs/wa'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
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

const ModalDirectChat: React.FC<Props> = ({ opened, onClose }: Props) => {
  const form = useForm({
    initialValues: defaultValues,
    validate: {
      number: (value) => {
        if (_.isEmpty(value)) {
          return 'Required'
        }
        return null
      },
    },
  })
  const [loading, setLoading] = useState<boolean>(false)

  const handleSubmit = async () => {
    try {
      setLoading(true)
      if (form.validate().hasErrors) {
        return
      }
      const number = `${form.values.number}@c.us`
      const isExist = await wa.contact.isExist(number)
      if (!isExist) {
        form.setFieldError('number', 'Number not exist')
        return
      }
      await wa.chat.openChatBottom(number)
      form.reset()
      onClose()
    } catch (error) {
    } finally {
      setLoading(false)
    }
  }

  const handleOnClose = () => {
    form.reset()
    onClose()
  }

  return (
    <Modal opened={opened} onClose={handleOnClose} w={650} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>Start a chat without saving number</Title>
          </Center>
          <TextInput
            label="Whatsapp number"
            placeholder="Number with country code "
            required
            {...form.getInputProps('number')}
          />
        </Stack>
        <Group align="end" justify="end">
          <Button loading={loading} disabled={loading} onClick={handleSubmit}>
            Chat now
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalDirectChat
