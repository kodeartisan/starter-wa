// src/components/Pages/Broadcast/Modal/ModalBroadcastContact.tsx
import InputContact from '@/components/Input/InputContact'
import InputSendLater from '@/components/Input/InputSendLater'
import InputTyping from '@/components/Input/InputTyping'
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import ModalFirstBroadcastWarning from '@/components/Modal/ModalFirstBroadcastWarning'
import { Media, Message, Setting, Status } from '@/constants'
import useLicense from '@/hooks/useLicense'
import db, { type BroadcastContact, type Label } from '@/libs/db'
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
  Button,
  Group,
  MultiSelect,
  Radio,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import { addMinutes, isFuture } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useMemo, useState } from 'react'
import { When } from 'react-if'

const defaultValues = {
  name: '',
  targetType: 'manual', // 'manual', 'labels', 'groups'
  numbers: [],
  selectedLabels: [] as string[],
  selectedGroups: [] as string[],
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
  const { groups } = useAppStore()
  const [showWarningModal, warningModalHandlers] = useDisclosure(false)
  const [isPreviewing, setIsPreviewing] = useState(false)

  const allLabels = useLiveQuery(async () => await db.labels.toArray(), [])

  const formatedLabels = useMemo(() => {
    return (
      allLabels
        ?.filter((label) => label.custom) // Only custom labels can be selected
        .map((label: Label) => ({
          label: label.label,
          value: label.id.toString(),
        })) || []
    )
  }, [allLabels])

  const formatedGroups = useMemo(() => {
    return (
      groups.map((group: any) => ({
        label: `${group.name} (${group.participants.length})`,
        value: group.id,
      })) || []
    )
  }, [groups])

  const form = useForm({
    initialValues: defaultValues,
    validate: (values) => {
      const errors: Record<string, any> = {
        scheduler: {},
      }

      if (values.targetType === 'manual' && _.isEmpty(values.numbers)) {
        errors.numbers = 'At least one number is required'
      } else if (license.isFree() && values.numbers.length > 5) {
        showModalUpgrade()
        errors.numbers = 'Free plan allows up to 5 contacts.'
      }

      if (values.targetType === 'labels' && _.isEmpty(values.selectedLabels)) {
        errors.selectedLabels = 'At least one label is required'
      }

      if (values.targetType === 'groups' && _.isEmpty(values.selectedGroups)) {
        errors.selectedGroups = 'At least one group is required'
      } else if (license.isFree() && values.selectedGroups.length > 5) {
        showModalUpgrade()
        errors.selectedGroups = 'Free plan allows up to 5 groups.'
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

      return errors
    },
    validateInputOnChange: [
      'numbers',
      'selectedLabels',
      'selectedGroups',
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
      const {
        name,
        numbers,
        isTyping,
        scheduler,
        targetType,
        selectedLabels,
        selectedGroups,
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

      let finalNumbers: string[] = []
      let isGroupBroadcast = false

      if (targetType === 'manual') {
        finalNumbers = numbers
      } else if (targetType === 'labels') {
        const selectedLabelObjects =
          allLabels?.filter((label) =>
            selectedLabels.includes(label.id.toString()),
          ) || []
        finalNumbers = _.chain(selectedLabelObjects)
          .flatMap((label) => label.numbers || [])
          .uniq()
          .value()
      } else if (targetType === 'groups') {
        finalNumbers = selectedGroups
        isGroupBroadcast = true
      }

      if (_.isEmpty(finalNumbers)) {
        alert(
          'No recipients selected. Please select contacts, labels, or groups.',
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
            finalNumbers.map((number: string) => {
              let contactName = null
              if (isGroupBroadcast) {
                const groupInfo = groups.find((g: any) => g.id === number)
                contactName = groupInfo?.name || number
              }
              return {
                broadcastId: newBroadcastId,
                number: isGroupBroadcast
                  ? number
                  : number.includes('@')
                    ? number
                    : `${number}@c.us`,
                name: contactName,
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
        <Stack>
          <TextInput
            label="Broadcast Name"
            placeholder="e.g., Weekly Newsletter"
            {...form.getInputProps('name')}
          />

          <Radio.Group
            label={<Text fw={500}>Broadcast Target</Text>}
            {...form.getInputProps('targetType')}
            withAsterisk
          >
            <Group mt="xs">
              <Radio value="manual" label="Manual Input" />
              <Radio value="labels" label="Select Labels" />
              <Radio value="groups" label="Select Groups" />
            </Group>
          </Radio.Group>

          <When condition={form.values.targetType === 'manual'}>
            <InputContact form={form} showSegmentation={false} />
          </When>

          <When condition={form.values.targetType === 'labels'}>
            <MultiSelect
              label="Select Labels"
              placeholder="Click to select labels"
              data={formatedLabels}
              {...form.getInputProps('selectedLabels')}
              searchable
              clearable
              error={form.errors.selectedLabels}
            />
          </When>

          <When condition={form.values.targetType === 'groups'}>
            <MultiSelect
              label="Select Groups"
              placeholder="Click to select groups"
              data={formatedGroups}
              {...form.getInputProps('selectedGroups')}
              searchable
              clearable
              error={form.errors.selectedGroups}
            />
          </When>

          <InputMessage form={inputMessageForm} />
          <InputTyping form={form} />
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
