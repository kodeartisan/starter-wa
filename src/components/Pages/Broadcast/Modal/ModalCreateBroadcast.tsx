// src/components/Pages/Broadcast/Modal/ModalCreateBroadcast.tsx
import InputSendLater from '@/components/Input/InputSendLater'
import InputTyping from '@/components/Input/InputTyping'
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import ModalFirstBroadcastWarning from '@/components/Modal/ModalFirstBroadcastWarning'
import { Media, Message, Setting, Status } from '@/constants'
import useLicense from '@/hooks/useLicense'
import db, { type BroadcastContact } from '@/libs/db'
import { storage } from '@/libs/storage'
import wa from '@/libs/wa'
import { useAppStore } from '@/stores/app'
import parse from '@/utils/parse'
import {
  formHasErrors,
  isTypeMessageMedia,
  showModalUpgrade,
} from '@/utils/util'
import { Icon } from '@iconify/react'
// ++ START: Import necessary components from Mantine for the new UI
import {
  Button,
  Fieldset,
  Group,
  NumberInput,
  ScrollArea,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core'
// ++ END: Import necessary components
import { useForm } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import { addMinutes, isFuture } from 'date-fns'
import _ from 'lodash'
import React, { useState } from 'react'
import ModalManageSources from './ModalManageSources'

const defaultValues = {
  name: '',
  numbers: [] as any[],
  isTyping: false,
  scheduler: {
    enabled: false,
    scheduledAt: addMinutes(new Date(), 5),
  },
  // ++ START: Add default values for new anti-blocking settings
  delayMin: 3,
  delayMax: 6,
  pauseEnabled: false,
  pauseAfter: 50,
  pauseDuration: 5,
  // ++ END: Add default values
}

interface Props {
  opened: boolean
  onClose: () => void
  onSuccess: () => void
}

const ModalCreateBroadcast: React.FC<Props> = ({
  opened,
  onClose,
  onSuccess,
}) => {
  const license = useLicense()
  const [showWarningModal, warningModalHandlers] = useDisclosure(false)
  const [showSourcesModal, sourcesModalHandlers] = useDisclosure(false)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const form = useForm({
    initialValues: defaultValues,
    validate: (values) => {
      const errors: Record<string, any> = { scheduler: {} }
      if (_.isEmpty(values.numbers)) {
        errors.numbers = 'At least one recipient is required'
      } else if (license.isFree() && values.numbers.length > 5) {
        showModalUpgrade()
        errors.numbers = 'Free plan allows up to 5 contacts.'
      }

      if (license.isFree() && values.scheduler.enabled) {
        form.setFieldValue('scheduler.enabled', false)
        showModalUpgrade()
        errors.scheduler.enabled = 'Scheduler is a Pro feature.'
      }

      if (values.scheduler.enabled && !values.scheduler.scheduledAt) {
        errors.scheduler.scheduledAt = 'Scheduled date and time is required.'
      } else if (
        values.scheduler.enabled &&
        values.scheduler.scheduledAt &&
        !isFuture(new Date(values.scheduler.scheduledAt))
      ) {
        errors.scheduler.scheduledAt = 'Scheduled time must be in the future.'
      }

      if (license.isFree() && values.isTyping) {
        form.setFieldValue('isTyping', false)
        showModalUpgrade()
        errors.isTyping = 'Typing effect is a Pro feature.'
      }
      // ++ START: Add validation for new anti-blocking fields
      if (values.delayMin < 1) {
        errors.delayMin = 'Minimum delay must be at least 1 second.'
      }
      if (values.delayMax < values.delayMin) {
        errors.delayMax =
          'Maximum delay must be greater than or equal to minimum delay.'
      }
      if (values.pauseEnabled) {
        if (!values.pauseAfter || values.pauseAfter < 1) {
          errors.pauseAfter = 'Must be a positive number.'
        }
        if (!values.pauseDuration || values.pauseDuration < 1) {
          errors.pauseDuration = 'Must be a positive number.'
        }
      }
      // ++ END: Add validation
      return errors
    },
    validateInputOnChange: [
      'numbers',
      'scheduler.enabled',
      'isTyping',
      'scheduler.scheduledAt',
      // ++ START: Add new fields to the validation trigger list
      'delayMin',
      'delayMax',
      'pauseAfter',
      'pauseDuration',
      // ++ END: Add new fields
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

  const handleUpdateRecipients = (newNumbers: any[]) => {
    form.setFieldValue('numbers', newNumbers)
    sourcesModalHandlers.close()
  }

  const handlePreviewBroadcast = async () => {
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
      // ++ START: Destructure new fields from form values to be saved
      const {
        name,
        numbers,
        isTyping,
        scheduler,
        delayMin,
        delayMax,
        pauseEnabled,
        pauseAfter,
        pauseDuration,
      } = form.values
      // ++ END: Destructure new fields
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

      const finalNumbers: { number: string; name: string }[] = numbers
      if (_.isEmpty(finalNumbers)) {
        alert(
          'No recipients selected. Please manage recipients and add at least one.',
        )
        return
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
            // ++ START: Save new anti-blocking settings to the database record
            delayMin: delayMin * 1000, // Store in milliseconds
            delayMax: delayMax * 1000, // Store in milliseconds
            pauseEnabled,
            pauseAfter,
            pauseDuration,
            pausedUntil: null,
            // ++ END: Save new settings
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

          const contactsToAdd: Omit<BroadcastContact, 'id'>[] =
            finalNumbers.map((contact) => {
              const isGroupBroadcast = contact.number.includes('@g.us')
              return {
                broadcastId: newBroadcastId,
                number: isGroupBroadcast
                  ? contact.number
                  : contact.number.includes('@')
                    ? contact.number
                    : `${contact.number}@c.us`,
                name: contact.name,
                status: broadcastStatus,
                scheduledAt: scheduleTime,
                sendAt: null,
                error: null,
              }
            })
          await db.broadcastContacts.bulkAdd(contactsToAdd)
          return newBroadcastId
        },
      )
      handleClose()
      onSuccess()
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
        <ScrollArea h={650}>
          <Stack>
            <TextInput
              label="Broadcast Name"
              placeholder="e.g., Weekly Newsletter"
              {...form.getInputProps('name')}
            />
            <Stack gap="xs">
              <Group justify="space-between">
                <Text fw={500}>Recipients ({form.values.numbers.length})</Text>
                <Button
                  variant="outline"
                  size="compact-sm"
                  onClick={sourcesModalHandlers.open}
                  leftSection={<Icon icon="tabler:users-plus" fontSize={16} />}
                >
                  Manage Recipients
                </Button>
              </Group>
              {form.errors.numbers && (
                <Text c="red" size="sm">
                  {form.errors.numbers}
                </Text>
              )}
            </Stack>

            <InputMessage form={inputMessageForm} />

            {/* ++ START: Add new UI section for the anti-blocking settings */}
            <Fieldset legend="Anti-Blocking Settings">
              <Stack>
                <InputTyping form={form} />
                <Group grow>
                  <NumberInput
                    label="Min Delay (sec)"
                    description="Minimum time between messages."
                    min={1}
                    {...form.getInputProps('delayMin')}
                  />
                  <NumberInput
                    label="Max Delay (sec)"
                    description="Maximum time between messages."
                    min={1}
                    {...form.getInputProps('delayMax')}
                  />
                </Group>
                <Switch
                  label="Pause after a number of messages"
                  {...form.getInputProps('pauseEnabled', { type: 'checkbox' })}
                />
                {form.values.pauseEnabled && (
                  <Group grow>
                    <NumberInput
                      label="Pause After (messages)"
                      description="Number of messages to send before pausing."
                      min={1}
                      {...form.getInputProps('pauseAfter')}
                    />
                    <NumberInput
                      label="Pause For (minutes)"
                      description="How long to pause the broadcast."
                      min={1}
                      {...form.getInputProps('pauseDuration')}
                    />
                  </Group>
                )}
              </Stack>
            </Fieldset>
            {/* ++ END: Add new UI section */}

            <InputSendLater form={form} />

            <Group justify="flex-end" mt="lg">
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
        </ScrollArea>
      </Modal>
      <ModalManageSources
        opened={showSourcesModal}
        onClose={sourcesModalHandlers.close}
        onSubmit={handleUpdateRecipients}
        initialRecipients={form.values.numbers}
      />
      <ModalFirstBroadcastWarning
        opened={showWarningModal}
        onClose={warningModalHandlers.close}
        onConfirm={handleWarningAccepted}
      />
    </>
  )
}
export default ModalCreateBroadcast
