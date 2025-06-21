// src/components/Pages/Settings/PageSettings.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import { Media } from '@/constants'
// ++ ADDED: Import useLicense hook and showModalUpgrade utility.
import useLicense from '@/hooks/useLicense'
import db from '@/libs/db'
import toast from '@/utils/toast'
import { showModalUpgrade } from '@/utils/util'
import { Stack } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import React, { useState } from 'react'
import ModalCustomField from '../MyContact/Modal/ModalCustomField'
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
  // ++ ADDED: Initialize license hook to check user's plan.
  const license = useLicense()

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

  // ++ ADDED: A new handler for the "Backup & Restore" button.
  /**
   * @description Checks license before opening the Backup & Restore modal.
   * If the user is on a free plan, it shows the upgrade modal instead.
   */
  const handleBackupRestoreClick = () => {
    if (license.isFree()) {
      showModalUpgrade()
      return
    }
    openBackupRestore()
  }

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
          <AppearanceCard />
          <CustomizationCard
            onManageLabels={openManageLabels}
            onManageCustomFields={openManageCustomFields}
          />
          <IntegrationsCard onAiSettings={openAiSettings} />
          {/* ++ MODIFIED: The onBackupRestore prop now uses the new handler function. */}
          <DataCard
            onBackupRestore={handleBackupRestoreClick}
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
