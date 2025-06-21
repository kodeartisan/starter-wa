// src/components/Pages/Broadcast/Modal/ModalCreateBroadcast.tsx
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import ModalFirstBroadcastWarning from '@/components/Modal/ModalFirstBroadcastWarning'
import { Media, Message, Setting, Status } from '@/constants'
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
import { ScrollArea, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import { addMinutes, isFuture } from 'date-fns'
import _ from 'lodash'
import React, { useEffect, useMemo, useState } from 'react'
// ++ MODIFIED: Import the new, smaller components
import AntiBlockingSettings from '../Form/AntiBlockingSettings'
import BroadcastActions from '../Form/BroadcastActions'
import BroadcastScheduler from '../Form/BroadcastScheduler'
import RecipientManager from '../Form/RecipientManager'
import ModalManageSources from './ModalManageSources'

// Default values remain unchanged
const defaultValues = {
  name: '',
  numbers: [] as any[],
  isTyping: false,
  scheduler: { enabled: false, scheduledAt: addMinutes(new Date(), 5) },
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

  const form = useForm({
    initialValues: defaultValues,
    validate: {
      numbers: (value) => {
        if (_.isEmpty(value)) return 'At least one recipient is required'
        if (license.isFree() && value.length > 5) {
          form.setFieldValue('numbers', _.initial(value))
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
        if (!value || value < 1)
          return 'Maximum delay must be at least 1 second.'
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
    validateInputOnChange: ['numbers'],
  })

  const {
    form: inputMessageForm,
    getMessage,
    insertBroadcastFile,
  } = useInputMessage()

  const estimatedTime = useMemo(() => {
    // ... estimation logic remains unchanged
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
    if (maxMinutes < 1) return 'Less than a minute.'
    if (minMinutes === maxMinutes)
      return `About ${minMinutes} minute${minMinutes > 1 ? 's' : ''}.`
    return `About ${minMinutes} to ${maxMinutes} minutes.`
  }, [form.values])

  useEffect(() => {
    // ... population logic for cloning remains unchanged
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
          scheduler: { enabled: false, scheduledAt: addMinutes(new Date(), 5) },
          delayMin: cloneData.delayMin ? cloneData.delayMin / 1000 : 3,
          delayMax: cloneData.delayMax ? cloneData.delayMax / 1000 : 6,
          pauseEnabled: !!cloneData.pauseEnabled,
          pauseAfter: cloneData.pauseAfter || 50,
          pauseDuration: cloneData.pauseDuration || 5,
        })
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
      form.reset()
      inputMessageForm.reset()
    }
  }, [cloneData, opened])

  // All handler functions (handleClose, handleUpdateRecipients, handlePreviewBroadcast, proceedWithBroadcast, etc.) remain here as they manage the modal's core logic.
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
    /* ... unchanged ... */
  }
  const proceedWithBroadcast = async () => {
    /* ... unchanged ... */
  }
  const handleSendBroadcast = async () => {
    /* ... unchanged ... */
  }
  const handleWarningAccepted = async () => {
    /* ... unchanged ... */
  }

  return (
    <>
      <Modal opened={opened} onClose={handleClose} w={750} withCloseButton>
        <ScrollArea h={650}>
          {/* ++ MODIFIED: The main stack is now composed of the new, smaller components. */}
          <Stack>
            <TextInput
              label="Broadcast Name"
              placeholder="e.g., Weekly Newsletter"
              {...form.getInputProps('name')}
            />

            <RecipientManager
              recipientCount={form.values.numbers.length}
              error={form.errors.numbers}
              onClear={() => form.setFieldValue('numbers', [])}
              onManage={sourcesModalHandlers.open}
            />

            <InputMessage form={inputMessageForm} />

            <AntiBlockingSettings form={form} />

            <BroadcastScheduler form={form} estimatedTime={estimatedTime} />

            <BroadcastActions
              onPreview={handlePreviewBroadcast}
              onSend={handleSendBroadcast}
              isPreviewing={isPreviewing}
              isScheduled={form.values.scheduler.enabled}
              scheduledAt={form.values.scheduler.scheduledAt}
            />
          </Stack>
        </ScrollArea>
      </Modal>

      {/* Supporting modals remain unchanged */}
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
