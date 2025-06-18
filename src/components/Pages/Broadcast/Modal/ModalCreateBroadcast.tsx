// src/components/Pages/Broadcast/Modal/ModalCreateBroadcast.tsx
import InputSendLater from '@/components/Input/InputSendLater'
import InputTyping from '@/components/Input/InputTyping'
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import ModalFirstBroadcastWarning from '@/components/Modal/ModalFirstBroadcastWarning'
import { Media, Message, Setting, Status } from '@/constants'
import useAi from '@/hooks/useAi'
import useLicense from '@/hooks/useLicense'
import db, { type Broadcast, type BroadcastContact } from '@/libs/db'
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
import {
  ActionIcon,
  Button,
  Fieldset,
  Group,
  NumberInput,
  Popover,
  ScrollArea,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import { addMinutes, isFuture } from 'date-fns'
import _ from 'lodash'
// ++ START: MODIFIED - Import `useMemo` from React for performance optimization.
import React, { useEffect, useMemo, useState } from 'react'
// ++ END: MODIFIED
import ModalManageSources from './ModalManageSources'

const defaultValues = {
  name: '',
  numbers: [] as any[],
  // MODIFIED: The form uses booleans for UI components like Switches.
  isTyping: false,
  scheduler: {
    enabled: false,
    scheduledAt: addMinutes(new Date(), 5),
  },
  delayMin: 3,
  delayMax: 6,
  pauseEnabled: false,
  pauseAfter: 50,
  pauseDuration: 5,
}

// ++ START: MODIFIED - Update the Props interface to accept recipients within cloneData.
interface Props {
  opened: boolean
  onClose: () => void
  onSuccess: () => void
  cloneData?: (Broadcast & { recipients?: any[] }) | null // Added optional recipients array
}
// ++ END: MODIFIED

const ModalCreateBroadcast: React.FC<Props> = ({
  opened,
  onClose,
  onSuccess,
  cloneData = null,
}) => {
  const license = useLicense()
  const [showWarningModal, warningModalHandlers] = useDisclosure(false)
  const [showSourcesModal, sourcesModalHandlers] = useDisclosure(false)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const ai = useAi()
  const form = useForm({
    initialValues: defaultValues,
    validate: {
      numbers: (value) => {
        if (_.isEmpty(value)) {
          return 'At least one recipient is required'
        }
        if (license.isFree() && value.length > 5) {
          showModalUpgrade()
          return 'Free plan allows up to 5 contacts.'
        }
        return null
      },
      isTyping: (value) => {
        if (license.isFree() && value) {
          form.setFieldValue('isTyping', false)
          showModalUpgrade()
          return 'Typing effect is a Pro feature.'
        }
        return null
      },
      scheduler: (value) => {
        if (license.isFree() && value.enabled) {
          form.setFieldValue('scheduler.enabled', false)
          showModalUpgrade()
          return 'Scheduler is a Pro feature.'
        }
        if (value.enabled && !value.scheduledAt) {
          return 'Scheduled date and time is required.'
        }
        if (
          value.enabled &&
          value.scheduledAt &&
          !isFuture(new Date(value.scheduledAt))
        ) {
          return 'Scheduled time must be in the future.'
        }
        return null
      },
      delayMin: (value) =>
        !value || value < 1 ? 'Minimum delay must be at least 1 second.' : null,
      delayMax: (value, values) => {
        if (!value || value < 1) {
          return 'Maximum delay must be at least 1 second.'
        }
        if (values.delayMin && value < values.delayMin) {
          return 'Max delay cannot be less than min delay.'
        }
        return null
      },
      pauseAfter: (value, values) =>
        values.pauseEnabled && (!value || value < 1)
          ? 'Please enter a valid number of messages.'
          : null,
      pauseDuration: (value, values) =>
        values.pauseEnabled && (!value || value < 1)
          ? 'Please enter a valid pause duration in minutes.'
          : null,
    },
  })
  const {
    form: inputMessageForm,
    getMessage,
    insertBroadcastFile,
  } = useInputMessage()

  // ++ START: ADDED - Broadcast Time Estimator Calculation
  // This `useMemo` hook calculates the estimated time for the broadcast to complete.
  // It re-calculates only when the number of recipients or the delay settings change,
  // improving performance by avoiding unnecessary recalculations on every render.
  const estimatedTime = useMemo(() => {
    const { numbers, delayMin, delayMax } = form.values
    const recipientCount = numbers.length
    // Do not show an estimate if there are no recipients or if delay values are invalid.
    if (
      recipientCount === 0 ||
      !delayMin ||
      !delayMax ||
      delayMin <= 0 ||
      delayMax <= 0
    ) {
      return ''
    }
    const minSeconds = recipientCount * delayMin
    const maxSeconds = recipientCount * delayMax
    // Convert total seconds to the nearest minute for a user-friendly display.
    const minMinutes = Math.round(minSeconds / 60)
    const maxMinutes = Math.round(maxSeconds / 60)
    // Handle cases where the total time is very short.
    if (maxMinutes < 1) {
      return 'Less than a minute.'
    }
    // If the minimum and maximum times are the same after rounding.
    if (minMinutes === maxMinutes) {
      return `About ${minMinutes} minute${minMinutes > 1 ? 's' : ''}.`
    }
    // The default case, providing a time range.
    return `About ${minMinutes} to ${maxMinutes} minutes.`
  }, [form.values.numbers.length, form.values.delayMin, form.values.delayMax])
  // ++ END: ADDED

  // MODIFIED: This effect now handles cloning by converting numeric DB values to booleans for the form.
  useEffect(() => {
    const populateForm = async () => {
      if (cloneData) {
        let recipientsToSet: any[] = []
        let nameSuffix = ' (Copy)' // Default for a standard clone.
        const broadcastName = `${cloneData.name || 'Broadcast'}`
        // Check if this is a "Resend to Failed" action by looking for a recipients array.
        if (cloneData.recipients && cloneData.recipients.length > 0) {
          recipientsToSet = cloneData.recipients
          nameSuffix = ' (Resend)'
        } else {
          // This is a standard clone, so fetch all recipients from the original broadcast.
          const originalRecipients = await db.broadcastContacts
            .where({ broadcastId: cloneData.id })
            .toArray()
          recipientsToSet = originalRecipients.map((contact) => ({
            number: contact.number,
            name: contact.name,
          }))
        }

        // Populate the main form fields.
        form.setValues({
          name: `${broadcastName}${nameSuffix}`,
          numbers: recipientsToSet,
          // Convert numeric DB value to boolean for the form's Switch component.
          isTyping: !!cloneData.isTyping,
          scheduler: {
            enabled: false, // Always reset scheduler for a clone or resend.
            scheduledAt: addMinutes(new Date(), 5),
          },
          delayMin: cloneData.delayMin ? cloneData.delayMin / 1000 : 3,
          delayMax: cloneData.delayMax ? cloneData.delayMax / 1000 : 6,
          // Convert numeric DB value to boolean for the form's Switch component.
          pauseEnabled: !!cloneData.pauseEnabled,
          pauseAfter: cloneData.pauseAfter || 50,
          pauseDuration: cloneData.pauseDuration || 5,
        })

        // Populate the message form fields (this logic is unchanged).
        const { type, message } = cloneData
        inputMessageForm.setFieldValue('type', type)
        switch (type) {
          case Message.TEXT:
            inputMessageForm.setFieldValue('inputText', message as string)
            break
          case Message.IMAGE:
          case Message.VIDEO:
          case Message.FILE:
            const mediaFile = await db.media
              .where({ parentId: cloneData.id, type: Media.BROADCAST })
              .first()
            const caption =
              (message as any)?.caption ||
              (typeof message === 'string' ? message : '')
            if (type === Message.IMAGE) {
              inputMessageForm.setFieldValue('inputImage', {
                file: mediaFile?.file || null,
                caption,
              })
            } else if (type === Message.VIDEO) {
              inputMessageForm.setFieldValue('inputVideo', {
                file: mediaFile?.file || null,
                caption,
              })
            } else {
              inputMessageForm.setFieldValue('inputFile', {
                file: mediaFile?.file || null,
                caption,
              })
            }
            break
          case Message.LOCATION:
            inputMessageForm.setFieldValue('inputLocation', message)
            break
          case Message.POLL:
            inputMessageForm.setFieldValue('inputPoll', message)
            break
        }
      }
    }
    if (opened && cloneData) {
      populateForm().catch(console.error)
    } else if (!opened) {
      // Reset forms when modal is closed.
      form.reset()
      inputMessageForm.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloneData, opened])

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

  // MODIFIED: The function that proceeds with the broadcast now converts boolean form values to numbers for DB storage.
  const proceedWithBroadcast = async () => {
    if (formHasErrors(form, inputMessageForm)) {
      return
    }
    try {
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
            // Convert boolean form values to number (1/0) for DB storage.
            isTyping: isTyping ? 1 : 0,
            isScheduler: isSchedulerEffectivelyEnabled ? 1 : 0,
            status: broadcastStatus,
            delayMin: delayMin * 1000,
            delayMax: delayMax * 1000,
            pauseEnabled: pauseEnabled ? 1 : 0,
            pauseAfter,
            pauseDuration,
            pausedUntil: null,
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
                  {' '}
                  Manage Recipients{' '}
                </Button>
              </Group>
              {form.errors.numbers && (
                <Text c="red" size="sm">
                  {' '}
                  {form.errors.numbers}{' '}
                </Text>
              )}
            </Stack>
            <InputMessage form={inputMessageForm} />
            <Fieldset
              legend={
                <Group gap="xs">
                  <Text fw={500}>Anti-Blocking Settings</Text>
                  <Popover width={300} position="top" withArrow shadow="md">
                    <Popover.Target>
                      <ActionIcon variant="transparent" radius="xl" size="sm">
                        <Icon icon="tabler:help-circle" />
                      </ActionIcon>
                    </Popover.Target>
                    <Popover.Dropdown style={{ pointerEvents: 'none' }}>
                      <Text size="sm">
                        {' '}
                        These settings help mimic human-like sending behavior to
                        reduce the risk of your account being blocked by
                        WhatsApp. It is highly recommended to use random delays
                        and pauses, especially when sending to a large number of
                        contacts.{' '}
                      </Text>
                    </Popover.Dropdown>
                  </Popover>
                </Group>
              }
            >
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
            <InputSendLater form={form} />
            {/* ++ START: ADDED - UI for Broadcast Time Estimator */}
            {/* This block displays the estimated completion time calculated in the `useMemo` hook. */}
            {/* It only renders when there is a valid estimation to show. */}
            {estimatedTime && (
              <Group
                justify="flex-start"
                mt="lg"
                p="xs"
                style={{
                  backgroundColor: 'var(--mantine-color-gray-0)',
                  borderRadius: 'var(--mantine-radius-sm)',
                  border: '1px solid var(--mantine-color-gray-2)',
                }}
              >
                <Icon
                  icon="tabler:clock-hour-4"
                  style={{
                    verticalAlign: 'middle',
                    color: 'var(--mantine-color-dimmed)',
                  }}
                />
                <Text size="sm" c="dimmed">
                  <b>Estimated Completion:</b> {estimatedTime}
                </Text>
              </Group>
            )}
            {/* ++ END: ADDED */}
            <Group justify="flex-end" mt="lg">
              <Button
                variant="outline"
                leftSection={<Icon icon="tabler:send-2" fontSize={18} />}
                onClick={handlePreviewBroadcast}
                loading={isPreviewing}
                disabled={isPreviewing}
              >
                {' '}
                Send Preview{' '}
              </Button>
              <Button
                leftSection={<Icon icon="tabler:send" fontSize={18} />}
                onClick={handleSendBroadcast}
              >
                {' '}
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
