// src/components/Modal/ModalCreateUpdateTemplate.tsx
import Modal from '@/components/Modal/Modal'
import { Media, Message } from '@/constants'
import db, { type BroadcastTemplate } from '@/libs/db'
import { formHasErrors, isTypeMessageMedia, resetForms } from '@/utils/util'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { useForm, yupResolver } from '@mantine/form'
import React, { useEffect } from 'react' // Import useEffect
import * as yup from 'yup'
import InputMessage from '../Input/Message/InputMessage'
import useInputMessage from '../Input/Message/useInputMessage'

interface Props {
  opened: boolean
  onClose: () => void
  data?: BroadcastTemplate | null // Prop for existing template data
}

const schema = yup.object().shape({
  name: yup.string().min(1, 'Required'),
})

const ModalCreateUpdateTemplate: React.FC<Props> = ({
  opened,
  onClose,
  data = null,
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

  useEffect(() => {
    if (opened) {
      if (data) {
        // Mode Edit: Modal terbuka dan ada data
        form.setValues({ name: data.name })
        const messageData = data.message as any
        const type = data.type

        inputMessageForm.reset() // Reset to clear previous state, especially file inputs
        inputMessageForm.setFieldValue('type', type)

        switch (type) {
          case Message.TEXT:
            inputMessageForm.setFieldValue('inputText', messageData as string)
            break
          case Message.IMAGE:
            inputMessageForm.setFieldValue(
              'inputImage.caption',
              messageData?.caption || '',
            )
            inputMessageForm.setFieldValue('inputImage.file', null) // File needs re-upload if changed
            break
          case Message.VIDEO:
            inputMessageForm.setFieldValue(
              'inputVideo.caption',
              messageData?.caption || '',
            )
            inputMessageForm.setFieldValue('inputVideo.file', null)
            break
          case Message.FILE:
            // Assuming caption is directly message for FILE type based on original save logic
            inputMessageForm.setFieldValue(
              'inputFile.caption',
              messageData as string, // If messageData is an object: messageData?.caption || ''
            )
            inputMessageForm.setFieldValue('inputFile.file', null)
            break
          case Message.LOCATION:
            inputMessageForm.setFieldValue('inputLocation', messageData)
            break
          case Message.POLL:
            inputMessageForm.setFieldValue('inputPoll', messageData)
            break
          default:
            // Fallback for types not explicitly handled or if messageData is a simple string
            if (typeof messageData === 'string' && !isTypeMessageMedia(type)) {
              inputMessageForm.setFieldValue('inputText', messageData)
            }
            break
        }
      } else {
        // Mode Create: Modal terbuka, tapi tidak ada data
        form.reset()
        inputMessageForm.reset()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, opened]) // Effect dependencies

  const handleSubmit = async () => {
    if (formHasErrors(form, inputMessageForm)) return

    const { type } = inputMessageForm.values
    const { name } = form.values
    const messagePayload = getMessage()

    if (data && data.id !== undefined) {
      // Mode Edit
      await db.broadcastTemplates.update(data.id, {
        name,
        type,
        message: messagePayload,
      })

      const newFileIsSelected =
        (type === Message.IMAGE && inputMessageForm.values.inputImage.file) ||
        (type === Message.VIDEO && inputMessageForm.values.inputVideo.file) ||
        (type === Message.FILE && inputMessageForm.values.inputFile.file)

      if (isTypeMessageMedia(type)) {
        if (newFileIsSelected) {
          // If a new file is selected, delete old media and add the new one
          await db.media
            .where({ parentId: data.id, type: Media.BROADCAST_TEMPLATE })
            .delete()
          await insertBroadcastFile(data.id, Media.BROADCAST_TEMPLATE)
        }
        // If no new file is selected, and type is still media, existing media is preserved.
      } else if (isTypeMessageMedia(data.type) && !isTypeMessageMedia(type)) {
        // If type changed from media to non-media, delete old media.
        await db.media
          .where({ parentId: data.id, type: Media.BROADCAST_TEMPLATE })
          .delete()
      }
    } else {
      // Mode Create
      const templateId = await db.broadcastTemplates.add({
        name,
        type,
        message: getMessage(),
      })
      if (isTypeMessageMedia(type)) {
        if (typeof templateId === 'number') {
          await insertBroadcastFile(templateId, Media.BROADCAST_TEMPLATE)
        } else {
          console.error('Failed to get templateId as number for media upload')
        }
      }
    }
    onClose() // This will trigger the reset in useEffect if opened state changes or use a specific handleClose
  }

  const handleClose = () => {
    // It's good practice to ensure forms are reset when modal is explicitly closed
    // The useEffect already handles reset on 'opened' and 'data' change,
    // but direct onClose call might need it if useEffect doesn't re-trigger correctly for all scenarios.
    // For this setup, useEffect should cover it.
    onClose()
  }

  return (
    <Modal opened={opened} onClose={handleClose} w={750} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>{data ? 'Edit' : 'Create'} Template</Title>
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
