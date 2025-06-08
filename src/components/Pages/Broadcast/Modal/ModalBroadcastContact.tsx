// src/components/Pages/Broadcast/Modal/ModalBroadcastContact.tsx
import InputContact from '@/components/Input/InputContact'
import InputSendLater from '@/components/Input/InputSendLater'
import InputTyping from '@/components/Input/InputTyping'
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import ModalFirstBroadcastWarning from '@/components/Modal/ModalFirstBroadcastWarning'
import { Media, Message, Setting, Status } from '@/constants' // NEW: Import Message
import useLicense from '@/hooks/useLicense'
import db, { type BroadcastContact } from '@/libs/db'
import { storage } from '@/libs/storage'
// NEW: Import wa and parse for direct sending and message parsing
import wa from '@/libs/wa'
// NEW: Import useAppStore to get the user's own number
import { useAppStore } from '@/stores/app'
import parse from '@/utils/parse'
import {
  formHasErrors,
  isTypeMessageMedia,
  showModalUpgrade,
} from '@/utils/util'
import { Icon } from '@iconify/react'
import { Button, Group, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import { addMinutes, isFuture } from 'date-fns'
import _ from 'lodash'
// NEW: Import useState for preview loading state
import React, { useState } from 'react'

const defaultValues = {
  name: '',
  numbers: [],
  isTyping: false,
  scheduler: {
    enabled: false,
    scheduledAt: addMinutes(new Date(), 5),
  },
}

interface Props {
  opened: boolean
  onClose: () => void
  onSuccess: () => void
}

const ModalBroadcastContact: React.FC<Props> = ({
  opened,
  onClose,
  onSuccess,
}) => {
  const license = useLicense()
  const [showWarningModal, warningModalHandlers] = useDisclosure(false)
  // NEW: Add loading state for the preview button
  const [isPreviewing, setIsPreviewing] = useState(false)

  const form = useForm({
    initialValues: defaultValues,
    validate: {
      numbers: (value) => {
        if (_.isEmpty(value)) {
          return 'At least one number is required'
        }
        if (license.isFree() && value.length > 5) {
          showModalUpgrade()
          return 'Free plan allows up to 5 contacts.'
        }
        return null
      },
      scheduler: {
        enabled: (value) => {
          if (license.isFree() && value) {
            form.setFieldValue('scheduler.enabled', false)
            showModalUpgrade()
            return 'Scheduler is a Pro feature.'
          }
          return null
        },
        scheduledAt: (value, values) => {
          if (values.scheduler.enabled && !value) {
            return 'Scheduled date and time is required.'
          }
          if (values.scheduler.enabled && value && !isFuture(new Date(value))) {
            return 'Scheduled time must be in the future.'
          }
          return null
        },
      },
      isTyping: (value) => {
        if (license.isFree() && value) {
          form.setFieldValue('isTyping', false)
          showModalUpgrade()
          return 'Typing effect is a Pro feature.'
        }
        return null
      },
    },
    validateInputOnChange: [
      'numbers',
      'scheduler.enabled',
      'isTyping',
      'scheduler.scheduledAt',
    ],
  })
  const {
    form: inputMessageForm,
    getMessage,
    insertBroadcastFile,
  } = useInputMessage()

  const handleClose = () => {
    form.reset()
    inputMessageForm.reset()
    onClose()
  }

  // NEW: Function to handle sending a preview message to the user's own number
  const handlePreviewBroadcast = async () => {
    // Validate only the message form for preview
    if (inputMessageForm.validate().hasErrors) {
      return
    }

    setIsPreviewing(true)
    const { profile } = useAppStore.getState()

    if (!profile || !profile.number) {
      alert('Could not retrieve your number for the preview. Please try again.')
      setIsPreviewing(false)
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
            alert('Please select an image file for the preview.')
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
            alert('Please select a video file for the preview.')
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
            alert('Please select a document file for the preview.')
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
          alert('This message type cannot be previewed.')
          return
      }
    } catch (error) {
      console.error('Failed to send broadcast preview:', error)
      alert('An error occurred while sending the preview.')
    } finally {
      setIsPreviewing(false)
    }
  }

  const proceedWithBroadcast = async () => {
    if (formHasErrors(form, inputMessageForm)) {
      return
    }
    try {
      const { name, numbers, isTyping, scheduler } = form.values
      const { type: messageType } = inputMessageForm.values
      const messageContent = getMessage()
      let broadcastStatus = Status.PENDING
      let isSchedulerEffectivelyEnabled = scheduler.enabled
      let scheduleTime: Date | null = null

      if (
        scheduler.enabled &&
        scheduler.scheduledAt &&
        isFuture(new Date(scheduler.scheduledAt))
      ) {
        broadcastStatus = Status.SCHEDULER
        scheduleTime = new Date(scheduler.scheduledAt)
      } else if (scheduler.enabled) {
        isSchedulerEffectivelyEnabled = false
        broadcastStatus = Status.PENDING
      }

      await db.transaction(
        'rw',
        db.broadcasts,
        db.broadcastContacts,
        db.media,
        async () => {
          const newBroadcastId = await db.broadcasts.add({
            name: name.trim() || `Broadcast - ${new Date().toLocaleString()}`,
            type: messageType,
            message: messageContent,
            isTyping: isTyping,
            isScheduler: isSchedulerEffectivelyEnabled,
            status: broadcastStatus,
          })
          if (typeof newBroadcastId !== 'number') {
            console.error('Failed to get a valid ID for the new broadcast.')
            throw new Error(
              'Failed to create broadcast record and get a valid ID.',
            )
          }

          if (isTypeMessageMedia(messageType)) {
            const fileToUpload =
              inputMessageForm.values.inputImage.file ||
              inputMessageForm.values.inputVideo.file ||
              inputMessageForm.values.inputFile.file
            if (fileToUpload) {
              await insertBroadcastFile(newBroadcastId, Media.BROADCAST)
            } else {
              console.warn(
                'Media message type selected, but no file provided in the form.',
              )
              throw new Error('A file is required for media type broadcasts.')
            }
          }

          const contactsToAdd: Omit<BroadcastContact, 'id'>[] = numbers.map(
            (number: string) => ({
              broadcastId: newBroadcastId,
              number: number.includes('@') ? number : `${number}@c.us`,
              name: null,
              status: broadcastStatus,
              scheduledAt: scheduleTime,
              sendAt: null,
              error: null,
            }),
          )
          await db.broadcastContacts.bulkAdd(contactsToAdd)
          return newBroadcastId
        },
      )
      handleClose()
    } catch (error: any) {
      console.error('Failed to send broadcast:', error)
      alert(`Error creating broadcast: ${error.message || 'Unknown error'}`)
    }
  }

  const handleSendBroadcast = async () => {
    const hasAcknowledged = await storage.get(
      Setting.HAS_ACKNOWLEDGED_BROADCAST_WARNING,
    )
    if (!hasAcknowledged) {
      warningModalHandlers.open()
    } else {
      await proceedWithBroadcast()
    }
  }

  const handleWarningAccepted = async () => {
    await storage.set(Setting.HAS_ACKNOWLEDGED_BROADCAST_WARNING, true)
    warningModalHandlers.close()
    await proceedWithBroadcast()
  }

  return (
    <>
      <Modal opened={opened} onClose={handleClose} w={750} withCloseButton>
        <Stack>
          <TextInput
            label="Broadcast Name"
            placeholder="e.g., Weekly Newsletter"
            {...form.getInputProps('name')}
          />
          <InputContact form={form} showSegmentation={false} />
          <InputMessage form={inputMessageForm} />
          <InputTyping form={form} />
          <InputSendLater form={form} />
          <Group justify="flex-end" mt="lg">
            {/* NEW: Preview button added here */}
            <Button
              variant="outline"
              leftSection={<Icon icon="tabler:send-2" fontSize={18} />}
              onClick={handlePreviewBroadcast}
              loading={isPreviewing}
              disabled={isPreviewing}
            >
              Send Preview
            </Button>
            <Button
              leftSection={<Icon icon="tabler:send" fontSize={18} />}
              onClick={handleSendBroadcast}
            >
              {form.values.scheduler.enabled &&
              form.values.scheduler.scheduledAt &&
              isFuture(new Date(form.values.scheduler.scheduledAt))
                ? 'Schedule Broadcast'
                : 'Send Broadcast'}
            </Button>
          </Group>
        </Stack>
      </Modal>
      <ModalFirstBroadcastWarning
        opened={showWarningModal}
        onClose={warningModalHandlers.close}
        onConfirm={handleWarningAccepted}
      />
    </>
  )
}

export default ModalBroadcastContact
