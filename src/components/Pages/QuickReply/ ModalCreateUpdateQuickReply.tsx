// src/components/Pages/QuickReply/ ModalCreateUpdateQuickReply.tsx
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import { Media, Message } from '@/constants'
import db, { type QuickReply } from '@/libs/db'
import { formHasErrors, isTypeMessageMedia } from '@/utils/util'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React, { useEffect } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  data?: Partial<QuickReply> | null
}

const ModalCreateUpdateQuickReply: React.FC<Props> = ({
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
    validate: {
      name: (value) => (_.isEmpty(value) ? 'Required' : null),
    },
  })

  useEffect(() => {
    if (opened) {
      if (data) {
        form.setValues({ name: data.name })
        const messageData = data.message as any
        const type = data.type
        inputMessageForm.reset()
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
            inputMessageForm.setFieldValue('inputImage.file', null)
            break
          case Message.VIDEO:
            inputMessageForm.setFieldValue(
              'inputVideo.caption',
              messageData?.caption || '',
            )
            inputMessageForm.setFieldValue('inputVideo.file', null)
            break
          case Message.FILE:
            inputMessageForm.setFieldValue(
              'inputFile.caption',
              messageData as string,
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
            if (typeof messageData === 'string' && !isTypeMessageMedia(type)) {
              inputMessageForm.setFieldValue('inputText', messageData)
            }
            break
        }
      } else {
        form.reset()
        inputMessageForm.reset()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, opened])

  // --- START REFACTOR ---

  // Separated logic for creating a new quick reply.
  const handleCreate = async () => {
    const { type } = inputMessageForm.values
    const { name } = form.values
    const quickReplyId = await db.quickReplies.add({
      name,
      type,
      message: getMessage(),
    })
    if (isTypeMessageMedia(type)) {
      if (typeof quickReplyId === 'number') {
        await insertBroadcastFile(quickReplyId, Media.QUICK_REPLY)
      } else {
        console.error('Failed to get quickReplyId as number')
      }
    }
  }

  // Separated logic for updating an existing quick reply.
  const handleUpdate = async () => {
    if (!data?.id) return
    const { type } = inputMessageForm.values
    const { name } = form.values
    const messagePayload = getMessage()

    await db.quickReplies.update(data.id, {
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
        await db.media
          .where({ parentId: data.id, type: Media.QUICK_REPLY })
          .delete()
        await insertBroadcastFile(data.id, Media.QUICK_REPLY)
      }
    } else if (isTypeMessageMedia(data.type) && !isTypeMessageMedia(type)) {
      await db.media
        .where({ parentId: data.id, type: Media.QUICK_REPLY })
        .delete()
    }
  }

  // The main submit handler now decides which function to call.
  const handleSubmit = async () => {
    if (formHasErrors(form, inputMessageForm)) return

    if (data && data.id !== undefined) {
      await handleUpdate()
    } else {
      await handleCreate()
    }
    onClose()
  }
  // --- END REFACTOR ---

  const handleClose = () => {
    onClose()
  }

  return (
    <Modal opened={opened} onClose={handleClose} w={750} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>{data?.id ? 'Edit' : 'Create'} Quick Reply</Title>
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

export default ModalCreateUpdateQuickReply
