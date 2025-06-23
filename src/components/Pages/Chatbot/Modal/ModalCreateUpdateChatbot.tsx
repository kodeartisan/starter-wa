// src/components/Pages/Chatbot/Modal/ModalCreateUpdateChatbot.tsx
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import { Media, Message } from '@/constants'
import db, { type Chatbot } from '@/libs/db'
import wa from '@/libs/wa'
import { useAppStore } from '@/stores/app'
import parse from '@/utils/parse'
import toast from '@/utils/toast'
import { formHasErrors, isTypeMessageMedia } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  Button,
  Center,
  Group,
  NumberInput,
  ScrollArea,
  Select,
  Stack,
  Switch,
  TagsInput,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React, { useEffect, useState } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  data?: Partial<Chatbot> | null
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
  const [isTesting, setIsTesting] = useState(false)
  const form = useForm({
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

  const matchTypeExamples = {
    CONTAINS:
      'e.g., If a message is "hello, I want info on price", the keyword "price" will match.',
    EXACT_MATCH:
      'e.g., Will only match if the incoming message is exactly "price".',
    STARTS_WITH:
      'e.g., If a message is "price info please", the keyword "price" will match.',
  }

  useEffect(() => {
    if (opened) {
      if (data) {
        form.setValues({
          name: data.name,
          keywords: data.keywords,
          matchType: data.matchType || 'CONTAINS',
          isTyping: data.isTyping !== undefined ? data.isTyping === 1 : true,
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
        form.reset()
        inputMessageForm.reset()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, opened])

  const handleClose = () => {
    onClose()
  }

  const handleSendTest = async () => {
    if (inputMessageForm.validate().hasErrors) {
      return
    }
    setIsTesting(true)
    const { profile } = useAppStore.getState()
    if (!profile || !profile.number) {
      toast.error(
        'Could not retrieve your number for the test. Please try again.',
      )
      setIsTesting(false)
      return
    }
    const myChatId = `${profile.number}@c.us`
    try {
      const { type } = inputMessageForm.values
      switch (type) {
        case Message.TEXT: {
          const text = await parse.text(
            inputMessageForm.values.inputText,
            myChatId,
          )
          await wa.send.text(myChatId, text)
          break
        }
        case Message.IMAGE: {
          const { file, caption } = inputMessageForm.values.inputImage
          if (!file) {
            toast.error('Please select an image file for the test.')
            return
          }
          const parsedCaption = await parse.text(caption, myChatId)
          await wa.send.file(myChatId, file, {
            type: 'image',
            caption: parsedCaption,
          })
          break
        }
        case Message.VIDEO: {
          const { file, caption } = inputMessageForm.values.inputVideo
          if (!file) {
            toast.error('Please select a video file for the test.')
            return
          }
          const parsedCaption = await parse.text(caption, myChatId)
          await wa.send.file(myChatId, file, {
            type: 'video',
            caption: parsedCaption,
          })
          break
        }
        case Message.FILE: {
          const { file, caption } = inputMessageForm.values.inputFile
          if (!file) {
            toast.error('Please select a document file for the test.')
            return
          }
          const parsedCaption = await parse.text(caption, myChatId)
          await wa.send.file(myChatId, file, {
            type: 'document',
            caption: parsedCaption,
          })
          break
        }
        case Message.LOCATION: {
          const locationData = inputMessageForm.values.inputLocation
          await wa.send.location(myChatId, { ...locationData })
          break
        }
        case Message.POLL: {
          const { name, choices } = inputMessageForm.values.inputPoll
          const pollName = await parse.text(name, myChatId)
          await wa.send.poll(myChatId, pollName, choices)
          break
        }
        default:
          toast.error('This message type cannot be tested.')
          return
      }
      toast.success('Test message sent to your number!')
    } catch (error) {
      console.error('Failed to send test message:', error)
      toast.error('An error occurred while sending the test message.')
    } finally {
      setIsTesting(false)
    }
  }

  // --- START REFACTOR ---

  const getRulePayload = () => {
    const { name, keywords, matchType, isTyping, delay } = form.values
    return {
      name,
      keywords,
      type: inputMessageForm.values.type,
      message: getMessage(),
      enabled: data ? data.enabled : 1,
      matchType,
      isTyping: isTyping ? 1 : 0,
      delay,
    }
  }

  const handleCreate = async () => {
    const rulePayload = getRulePayload()
    const ruleId = await db.chatbot.add(rulePayload as any)
    if (isTypeMessageMedia(rulePayload.type)) {
      if (typeof ruleId === 'number') {
        await insertBroadcastFile(ruleId, 'CHATBOT_REPLY')
      }
    }
  }

  const handleUpdate = async () => {
    if (!data?.id) return
    const rulePayload = getRulePayload()
    const { type } = inputMessageForm.values
    await db.chatbot.update(data.id, rulePayload)

    const newFileIsSelected =
      (type === Message.IMAGE && inputMessageForm.values.inputImage.file) ||
      (type === Message.VIDEO && inputMessageForm.values.inputVideo.file) ||
      (type === Message.FILE && inputMessageForm.values.inputFile.file)

    if (isTypeMessageMedia(type) && newFileIsSelected) {
      await db.media
        .where({ parentId: data.id, type: 'CHATBOT_REPLY' })
        .delete()
      await insertBroadcastFile(data.id, 'CHATBOT_REPLY')
    }
  }

  const handleSubmit = async () => {
    if (formHasErrors(form, inputMessageForm)) return

    if (data && data.id) {
      await handleUpdate()
    } else {
      await handleCreate()
    }
    handleClose()
  }

  // --- END REFACTOR ---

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
            data={[
              { value: 'CONTAINS', label: 'Contains Keyword' },
              { value: 'EXACT_MATCH', label: 'Exact Match' },
              { value: 'STARTS_WITH', label: 'Starts With' },
            ]}
            required
            {...form.getInputProps('matchType')}
          />
          <Text c="dimmed" size="xs" mt={-10}>
            {
              matchTypeExamples[
                form.values.matchType as keyof typeof matchTypeExamples
              ]
            }
          </Text>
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
          <InputMessage form={inputMessageForm} />
          <Group justify="space-between" mt="md">
            <Button
              variant="outline"
              onClick={handleSendTest}
              loading={isTesting}
              leftSection={<Icon icon="tabler:send" fontSize={18} />}
            >
              Send Test Message
            </Button>
            <Group>
              <Button variant="default" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>
                {data?.id ? 'Save Changes' : 'Create Rule'}
              </Button>
            </Group>
          </Group>
        </Stack>
      </ScrollArea>
    </Modal>
  )
}

export default ModalCreateUpdateChatbot
