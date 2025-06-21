// src/components/Pages/Settings/PageSettings.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import { Media, Status } from '@/constants'
import db from '@/libs/db'
import toast from '@/utils/toast'
import { Alert, Stack } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import React, { useState } from 'react'
import ModalCustomField from '../MyContact/Modal/ModalCustomField'
// ++ MODIFIED: Import the new, smaller card components
import AppearanceCard from './AppearanceCard'
import CustomizationCard from './CustomizationCard'
import DangerZoneCard from './DangerZoneCard'
import DataCard from './DataCard'
import IntegrationsCard from './IntegrationsCard'
import ModalAiSettings from './Modal/ModalAiSettings'
import ModalBackupRestore from './Modal/ModalBackupRestore'
import ModalExportSettings from './Modal/ModalExportSettings'
import ModalManageLabels from './Modal/ModalManageLabels'

const PageSettings: React.FC = () => {
  // State for various modals remains the same
  const [aiSettingsOpened, { open: openAiSettings, close: closeAiSettings }] =
    useDisclosure(false)
  const [
    backupRestoreOpened,
    { open: openBackupRestore, close: closeBackupRestore },
  ] = useDisclosure(false)
  const [
    manageLabelsOpened,
    { open: openManageLabels, close: closeManageLabels },
  ] = useDisclosure(false)
  const [
    exportSettingsOpened,
    { open: openExportSettings, close: closeExportSettings },
  ] = useDisclosure(false)
  const [
    manageCustomFieldsOpened,
    { open: openManageCustomFields, close: closeManageCustomFields },
  ] = useDisclosure(false)
  const [isCleaning, setIsCleaning] = useState(false)

  // Handlers for clearing data remain the same
  const handleClearBroadcastHistory = async () => {
    if (
      confirm(
        'Are you sure you want to delete ALL broadcast history? This cannot be undone.',
      )
    ) {
      setIsCleaning(true)
      try {
        await db.transaction(
          'rw',
          db.broadcasts,
          db.broadcastContacts,
          db.media,
          async () => {
            await db.broadcastContacts.clear()
            await db.broadcasts.clear()
            await db.media.where({ type: Media.BROADCAST }).delete()
          },
        )
        toast.success('Broadcast history has been cleared.')
      } catch (error) {
        console.error('Failed to clear broadcast history:', error)
        toast.error('An error occurred while clearing data.')
      } finally {
        setIsCleaning(false)
      }
    }
  }

  const handleClearStatuses = async () => {
    if (
      confirm(
        'Are you sure you want to delete ALL statuses? This cannot be undone.',
      )
    ) {
      setIsCleaning(true)
      try {
        await db.transaction('rw', db.userStatuses, db.media, async () => {
          await db.userStatuses.clear()
          await db.media.where({ type: Media.STATUS_CONTENT }).delete()
        })
        toast.success('All statuses have been cleared.')
      } catch (error) {
        console.error('Failed to clear statuses:', error)
        toast.error('An error occurred while clearing data.')
      } finally {
        setIsCleaning(false)
      }
    }
  }

  return (
    <>
      <LayoutPage title="Settings" width={700}>
        <Stack p="md" gap="lg">
          {/* ++ MODIFIED: The page layout is now composed of the new card components */}
          <AppearanceCard />
          <CustomizationCard
            onManageLabels={openManageLabels}
            onManageCustomFields={openManageCustomFields}
          />
          <IntegrationsCard onAiSettings={openAiSettings} />
          <DataCard
            onBackupRestore={openBackupRestore}
            onExportSettings={openExportSettings}
          />
          <DangerZoneCard
            isCleaning={isCleaning}
            onClearHistory={handleClearBroadcastHistory}
            onClearStatuses={handleClearStatuses}
          />
        </Stack>
      </LayoutPage>

      {/* Modals for settings remain unchanged */}
      <ModalAiSettings opened={aiSettingsOpened} onClose={closeAiSettings} />
      <ModalBackupRestore
        opened={backupRestoreOpened}
        onClose={closeBackupRestore}
      />
      <ModalManageLabels
        opened={manageLabelsOpened}
        onClose={closeManageLabels}
      />
      <ModalExportSettings
        opened={exportSettingsOpened}
        onClose={closeExportSettings}
      />
      <ModalCustomField
        opened={manageCustomFieldsOpened}
        onClose={closeManageCustomFields}
      />
    </>
  )
}

export default PageSettings
