// src/components/Pages/Chatbot/Modal/ModalCreateUpdateChatbot.tsx
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import { Media, Message } from '@/constants'
import db, { type Chatbot } from '@/libs/db'
import { formHasErrors, isTypeMessageMedia } from '@/utils/util'
import {
  Button,
  Center,
  Group,
  NumberInput, // ++ ADDED: Import NumberInput
  ScrollArea,
  Select,
  Stack,
  Switch, // ++ ADDED: Import Switch
  TagsInput,
  TextInput,
  Title,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React, { useEffect } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  data?: Chatbot | null
}

const ModalCreateUpdateChatbot: React.FC<Props> = ({
  opened,
  onClose,
  data = null,
}) => {
  const {
    form: inputMessageForm,
    getMessage,
    insertBroadcastFile,
  } = useInputMessage()

  const form = useForm({
    // ++ MODIFIED: Added `isTyping` and `delay` to the form's initial values.
    initialValues: {
      name: '',
      keywords: [] as string[],
      matchType: 'CONTAINS',
      isTyping: true,
      delay: 1,
    },
    validate: {
      name: (value) => (_.isEmpty(value) ? 'Rule name is required' : null),
      keywords: (value) =>
        value.length === 0 ? 'At least one keyword is required' : null,
      matchType: (value) =>
        _.isEmpty(value) ? 'Match type is required' : null,
    },
  })

  useEffect(() => {
    if (opened) {
      if (data) {
        // Edit Mode
        // ++ MODIFIED: Populate all form fields from the existing data.
        form.setValues({
          name: data.name,
          keywords: data.keywords,
          matchType: data.matchType || 'CONTAINS',
          isTyping: data.isTyping ?? true,
          delay: data.delay ?? 1,
        })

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
        // Create Mode
        form.reset()
        inputMessageForm.reset()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, opened])

  const handleClose = () => {
    onClose()
  }

  const handleSubmit = async () => {
    if (formHasErrors(form, inputMessageForm)) return

    const { type } = inputMessageForm.values
    // ++ MODIFIED: Destructure new fields from form values.
    const { name, keywords, matchType, isTyping, delay } = form.values
    const messagePayload = getMessage()
    const CHATBOT_REPLY_MEDIA_TYPE = 'CHATBOT_REPLY'

    // [MODIFIED] The 'enabled' property now uses a number (1 for true/enabled) to align with the new schema.
    const rulePayload = {
      name,
      keywords,
      type,
      message: messagePayload,
      enabled: data ? data.enabled : 1,
      matchType,
      isTyping,
      delay,
    }

    if (data && data.id) {
      // Update logic
      await db.chatbot.update(data.id, rulePayload)
      const newFileIsSelected =
        (type === Message.IMAGE && inputMessageForm.values.inputImage.file) ||
        (type === Message.VIDEO && inputMessageForm.values.inputVideo.file) ||
        (type === Message.FILE && inputMessageForm.values.inputFile.file)

      if (isTypeMessageMedia(type) && newFileIsSelected) {
        await db.media
          .where({ parentId: data.id, type: CHATBOT_REPLY_MEDIA_TYPE })
          .delete()
        await insertBroadcastFile(data.id, CHATBOT_REPLY_MEDIA_TYPE)
      }
    } else {
      // Create logic
      // @ts-ignore
      const ruleId = await db.chatbot.add(rulePayload)
      if (isTypeMessageMedia(type)) {
        if (typeof ruleId === 'number') {
          await insertBroadcastFile(ruleId, CHATBOT_REPLY_MEDIA_TYPE)
        }
      }
    }
    handleClose()
  }

  return (
    <Modal opened={opened} onClose={handleClose} w={750} withCloseButton>
      <ScrollArea h={680}>
        <Stack>
          <TextInput
            label="Rule Name"
            placeholder="e.g., Info Produk A"
            required
            {...form.getInputProps('name')}
          />
          <TagsInput
            label="Keywords"
            description="Press Enter to add a keyword. The reply will be sent if a message contains any of these words."
            placeholder="e.g., price, product"
            required
            {...form.getInputProps('keywords')}
          />
          <Select
            label="Keyword Match Type"
            description="Select how the bot should match the keywords in a message."
            data={[
              { value: 'CONTAINS', label: 'Contains Keyword' },
              { value: 'EXACT_MATCH', label: 'Exact Match' },
              { value: 'STARTS_WITH', label: 'Starts With' },
            ]}
            required
            {...form.getInputProps('matchType')}
          />
          {/* ++ START: ADDED - New inputs for delay and typing effect. */}
          <Group grow>
            <NumberInput
              label="Delay before reply (seconds)"
              description="Wait for a few seconds before replying."
              min={0}
              {...form.getInputProps('delay')}
            />
            <Switch
              label="Typing effect"
              description="Show 'typing...' status before sending a reply."
              {...form.getInputProps('isTyping', { type: 'checkbox' })}
              styles={{ root: { alignSelf: 'flex-end' } }}
            />
          </Group>
          {/* ++ END: ADDED */}
          <InputMessage form={inputMessageForm} />
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={handleClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              {data ? 'Save Changes' : 'Create Rule'}
            </Button>
          </Group>
        </Stack>
      </ScrollArea>
    </Modal>
  )
}

export default ModalCreateUpdateChatbot
