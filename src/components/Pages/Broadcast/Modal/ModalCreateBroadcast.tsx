// src/components/Pages/Broadcast/Modal/ModalCreateBroadcast.tsx
import InputMessage from '@/components/Input/Message/InputMessage'
import Modal from '@/components/Modal/Modal'
import ModalFirstBroadcastWarning from '@/components/Modal/ModalFirstBroadcastWarning'
import type { Broadcast } from '@/libs/db'
import { ScrollArea, Stack, TextInput } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import React from 'react'
// ++ MODIFIED: Import the new, smaller components and the custom hook.
import AntiBlockingSettings from '../Form/AntiBlockingSettings'
import BroadcastActions from '../Form/BroadcastActions'
import BroadcastScheduler from '../Form/BroadcastScheduler'
import RecipientManager from '../Form/RecipientManager'
import { useBroadcastForm } from '../hooks/useBroadcastForm' // Import the new hook
import ModalManageSources from './ModalManageSources'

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
  const [showWarningModal, warningModalHandlers] = useDisclosure(false)
  const [showSourcesModal, sourcesModalHandlers] = useDisclosure(false)

  // ++ ADDED: Use the custom hook to encapsulate all logic.
  const {
    form,
    inputMessageForm,
    isPreviewing,
    estimatedTime,
    handleClose,
    handlePreviewBroadcast,
    handleSendBroadcast,
    handleWarningAccepted,
  } = useBroadcastForm({
    cloneData,
    onSuccess,
    onClose,
  })

  // This handler remains in the component as it deals with another modal's state.
  const handleUpdateRecipients = (newNumbers: any[]) => {
    form.setFieldValue('numbers', newNumbers)
    sourcesModalHandlers.close()
  }

  // This handler orchestrates the send action, opening the warning modal if needed.
  const onSendClick = async () => {
    const result = await handleSendBroadcast()
    if (result === false) {
      warningModalHandlers.open()
    }
  }

  return (
    <>
      <Modal opened={opened} onClose={handleClose} w={750} withCloseButton>
        <ScrollArea h={650}>
          {/* ++ MODIFIED: The main stack is now composed of the new, smaller components, 
              and its props are sourced from the custom hook. */}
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
              onSend={onSendClick}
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
        onConfirm={async () => {
          warningModalHandlers.close()
          await handleWarningAccepted()
        }}
      />
    </>
  )
}

export default ModalCreateBroadcast
