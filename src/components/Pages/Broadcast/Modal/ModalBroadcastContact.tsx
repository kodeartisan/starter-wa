// src/components/Pages/Broadcast/Modal/ModalBroadcastContact.tsx

import InputContact from '@/components/Input/InputContact'
import InputSendLater from '@/components/Input/InputSendLater'
import InputTyping from '@/components/Input/InputTyping'
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import ModalFirstBroadcastWarning from '@/components/Modal/ModalFirstBroadcastWarning'
import { Media, Setting, Status } from '@/constants' // NEW: Import Setting
import useLicense from '@/hooks/useLicense'
import db, { type BroadcastContact } from '@/libs/db'
// NEW: Import storage, new modal, and useDisclosure hook
import { storage } from '@/libs/storage'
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
import React from 'react'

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
  // NEW: Add disclosure for the warning modal
  const [showWarningModal, warningModalHandlers] = useDisclosure(false)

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

  // NEW: Moved the core logic to its own function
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
      handleClose() // Use handleClose to reset forms and close modal
    } catch (error: any) {
      console.error('Failed to send broadcast:', error)
      alert(`Error creating broadcast: ${error.message || 'Unknown error'}`)
    }
  }

  // NEW: Gatekeeper function to check for warning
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

  // NEW: Function to handle confirmation from the warning modal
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
            <Button
              leftSection={<Icon icon="tabler:send" fontSize={18} />}
              onClick={handleSendBroadcast} // MODIFIED: This now calls the gatekeeper function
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
