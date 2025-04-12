import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import { BroadcastFile, Message } from '@/constants'
import db from '@/libs/db'
import { formHasErrors, resetForms } from '@/utils/util'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { useForm, yupResolver } from '@mantine/form'
import React from 'react'
import * as yup from 'yup'

interface Props {
  opened: boolean
  onClose: () => void
}

const schema = yup.object().shape({
  name: yup.string().min(1, 'Required'),
})

const ModalCreateUpdateTemplate: React.FC<Props> = ({
  opened,
  onClose,
}: Props) => {
  const {
    form: inputMessageForm,
    getMessage,
    insertBroadcastFile,
  } = useInputMessage()
  const form = useForm({
    initialValues: {
      name: '',
    },
    validate: yupResolver(schema),
  })

  const handleSubmit = async () => {
    if (formHasErrors(form, inputMessageForm)) return
    const { type } = inputMessageForm.values
    const { name } = form.values
    const templateId = await db.broadcastTemplates.add({
      name,
      type,
      message: getMessage(),
    })

    if (
      [Message.MEDIA, Message.IMAGE, Message.VIDEO, Message.FILE].includes(type)
    ) {
      await insertBroadcastFile(templateId, BroadcastFile.TEMPLATE)
    }

    onClose()
    resetForms(form, inputMessageForm)
  }

  return (
    <Modal opened={opened} onClose={onClose} w={750} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>Create Template</Title>
          </Center>
          <TextInput label="Name" required {...form.getInputProps('name')} />
          <InputMessage disabledTemplateButton form={inputMessageForm} />
        </Stack>
        <Group align="end" justify="end">
          <Button onClick={handleSubmit}>Submit</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalCreateUpdateTemplate
