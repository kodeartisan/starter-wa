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
import toast from '@/utils/toast'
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
import React, { useEffect, useMemo, useState } from 'react'
import ModalManageSources from './ModalManageSources'

const defaultValues = {
  name: '',
  numbers: [] as any[],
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

interface Props {
  opened: boolean
  onClose: () => void
  onSuccess: () => void
  cloneData?: (Broadcast & { recipients?: any[] }) | null
}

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

  const estimatedTime = useMemo(() => {
    const {
      numbers,
      delayMin,
      delayMax,
      pauseEnabled,
      pauseAfter,
      pauseDuration,
    } = form.values
    const recipientCount = numbers.length

    if (
      recipientCount === 0 ||
      !delayMin ||
      !delayMax ||
      delayMin <= 0 ||
      delayMax <= 0
    ) {
      return ''
    }

    let minSeconds = recipientCount * delayMin
    let maxSeconds = recipientCount * delayMax

    if (pauseEnabled && pauseAfter > 0 && pauseDuration > 0) {
      const numberOfPauses = Math.floor((recipientCount - 1) / pauseAfter)
      if (numberOfPauses > 0) {
        const totalPauseSeconds = numberOfPauses * pauseDuration * 60
        minSeconds += totalPauseSeconds
        maxSeconds += totalPauseSeconds
      }
    }

    const minMinutes = Math.round(minSeconds / 60)
    const maxMinutes = Math.round(maxSeconds / 60)

    if (maxMinutes < 1) {
      return 'Less than a minute.'
    }
    if (minMinutes === maxMinutes) {
      return `About ${minMinutes} minute${minMinutes > 1 ? 's' : ''}.`
    }
    return `About ${minMinutes} to ${maxMinutes} minutes.`
  }, [
    form.values.numbers.length,
    form.values.delayMin,
    form.values.delayMax,
    form.values.pauseEnabled,
    form.values.pauseAfter,
    form.values.pauseDuration,
  ])

  useEffect(() => {
    const populateForm = async () => {
      if (cloneData) {
        let recipientsToSet: any[] = []
        let nameSuffix = ' (Copy)'
        const broadcastName = `${cloneData.name || 'Broadcast'}`
        if (cloneData.recipients && cloneData.recipients.length > 0) {
          recipientsToSet = cloneData.recipients
          nameSuffix = ' (Resend)'
        } else {
          const originalRecipients = await db.broadcastContacts
            .where({ broadcastId: cloneData.id })
            .toArray()
          recipientsToSet = originalRecipients.map((contact) => ({
            number: contact.number,
            name: contact.name,
          }))
        }

        form.setValues({
          name: `${broadcastName}${nameSuffix}`,
          numbers: recipientsToSet,
          isTyping: !!cloneData.isTyping,
          scheduler: {
            enabled: false,
            scheduledAt: addMinutes(new Date(), 5),
          },
          delayMin: cloneData.delayMin ? cloneData.delayMin / 1000 : 3,
          delayMax: cloneData.delayMax ? cloneData.delayMax / 1000 : 6,
          pauseEnabled: !!cloneData.pauseEnabled,
          pauseAfter: cloneData.pauseAfter || 50,
          pauseDuration: cloneData.pauseDuration || 5,
        })

        const { type, message } = cloneData
        inputMessageForm.setFieldValue('type', type)

        // START: MODIFIED LOGIC FOR CLONING MEDIA
        // This switch handles populating the message form based on the type of message
        // being cloned. The key change is for media types (IMAGE, VIDEO, FILE).
        switch (type) {
          case Message.TEXT:
            inputMessageForm.setFieldValue('inputText', message as string)
            break

          case Message.IMAGE:
          case Message.VIDEO:
          case Message.FILE:
            // When cloning a media message, we fetch the existing file from the database
            // instead of asking the user to re-upload it.
            const mediaFile = await db.media
              .where({ parentId: cloneData.id, type: Media.BROADCAST })
              .first()

            // The caption is extracted from the original message object.
            const caption =
              (message as any)?.caption ||
              (typeof message === 'string' ? message : '')

            // Based on the message type, we populate the correct form field (`inputImage`, `inputVideo`, etc.)
            // with both the fetched file and its caption.
            if (type === Message.IMAGE) {
              inputMessageForm.setFieldValue('inputImage', {
                file: mediaFile?.file || null, // The existing File object is placed here.
                caption,
              })
            } else if (type === Message.VIDEO) {
              inputMessageForm.setFieldValue('inputVideo', {
                file: mediaFile?.file || null, // The existing File object is placed here.
                caption,
              })
            } else {
              inputMessageForm.setFieldValue('inputFile', {
                file: mediaFile?.file || null, // The existing File object is placed here.
                caption,
              })
            }
            break
          // END: MODIFIED LOGIC FOR CLONING MEDIA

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
      form.reset()
      inputMessageForm.reset()
    }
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
      toast.error(
        'Could not retrieve your number for the preview. Please try again.',
      )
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
            toast.error('Please select an image file for the preview.')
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
            toast.error('Please select a video file for the preview.')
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
            toast.error('Please select a document file for the preview.')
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
          toast.error('This message type cannot be previewed.')
          return
      }
    } catch (error) {
      console.error('Failed to send broadcast preview:', error)
      toast.error('An error occurred while sending the preview.')
    } finally {
      setIsPreviewing(false)
    }
  }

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
        toast.error(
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
      toast.error(
        `Error creating broadcast: ${error.message || 'Unknown error'}`,
      )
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
                {/* ++ START: MODIFIED - The management buttons are now grouped together. */}
                <Group>
                  {/* This button clears the recipient list.
- It sets the 'numbers' array in the form state to an empty array.
- It's disabled when the recipient list is already empty to prevent unnecessary clicks. */}
                  <Button
                    variant="outline"
                    color="red"
                    size="compact-sm"
                    onClick={() => form.setFieldValue('numbers', [])}
                    disabled={form.values.numbers.length === 0}
                    leftSection={<Icon icon="tabler:x" fontSize={16} />}
                  >
                    Clear Recipients
                  </Button>
                  <Button
                    variant="outline"
                    size="compact-sm"
                    onClick={sourcesModalHandlers.open}
                    leftSection={
                      <Icon icon="tabler:users-plus" fontSize={16} />
                    }
                  >
                    Manage Recipients
                  </Button>
                </Group>
                {/* ++ END: MODIFIED */}
              </Group>

              {form.errors.numbers && (
                <Text c="red" size="sm">
                  {form.errors.numbers}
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
                        These settings help mimic human-like sending behavior to
                        reduce the risk of your account being blocked by
                        WhatsApp. It is highly recommended to use random delays
                        and pauses, especially when sending to a large number of
                        contacts.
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
