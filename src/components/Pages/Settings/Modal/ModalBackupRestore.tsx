// src/components/Pages/Settings/Modal/ModalBackupRestore.tsx
import Modal from '@/components/Modal/Modal'
import db from '@/libs/db'
import { base64ToBlob, blobToBase64 } from '@/utils/convert'
import { Icon } from '@iconify/react'
import {
  Alert,
  Button,
  Card,
  Center,
  Divider,
  FileInput,
  Group,
  Loader,
  Progress,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import FileSaver from 'file-saver'
import React, { useState } from 'react'

// Define the structure of the backup JSON file
interface BackupData {
  [tableName: string]: any[]
}

// Define props for the modal, expecting state controllers from the parent
interface Props {
  opened: boolean
  onClose: () => void
}

const ModalBackupRestore: React.FC<Props> = ({ opened, onClose }) => {
  // State for loading indicators and progress tracking
  const [isBackingUp, setIsBackingUp] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)
  const [restoreProgress, setRestoreProgress] = useState(0)
  const [restoreMessage, setRestoreMessage] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Confirmation modal for the restore operation
  const [
    showRestoreConfirm,
    { open: openRestoreConfirm, close: closeRestoreConfirm },
  ] = useDisclosure(false)

  // State for the file to be restored
  const [restoreFile, setRestoreFile] = useState<File | null>(null)

  // This is a list of tables that contain File objects that need special handling (Base64 conversion)
  const tablesWithFiles = ['media', 'userStatuses']

  /**
   * @description Resets all local state for the modal.
   */
  const resetState = () => {
    setIsBackingUp(false)
    setIsRestoring(false)
    setRestoreProgress(0)
    setRestoreMessage('')
    setError(null)
    setRestoreFile(null)
    closeRestoreConfirm()
  }

  /**
   * @description Handles closing the main modal.
   */
  const handleClose = () => {
    resetState()
    onClose()
  }

  /**
   * @description Initiates the backup process. It reads all data from IndexedDB,
   * converts binary File objects to Base64, and saves the result as a JSON file.
   */
  const handleBackup = async () => {
    setIsBackingUp(true)
    setError(null)
    try {
      const backupData: BackupData = {}
      // Iterate over all table names defined in the Dexie database schema
      for (const table of db.tables) {
        const tableName = table.name
        let records = await table.toArray()

        // Special handling for tables containing File objects
        if (tablesWithFiles.includes(tableName)) {
          records = await Promise.all(
            records.map(async (record) => {
              // The 'file' property holds the binary data
              if (record.file instanceof File) {
                const base64 = await blobToBase64(record.file)
                // Return a new object with the file replaced by its Base64 representation
                return { ...record, file: { base64, type: record.file.type } }
              }
              return record
            }),
          )
        }
        backupData[tableName] = records
      }

      // Create a blob from the JSON data and save it using FileSaver
      const blob = new Blob([JSON.stringify(backupData, null, 2)], {
        type: 'application/json',
      })
      const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      FileSaver.saveAs(blob, `wa-crm-backup-${timestamp}.json`)
    } catch (err: any) {
      console.error('Backup failed:', err)
      setError(`Backup failed: ${err.message || 'An unknown error occurred.'}`)
    } finally {
      setIsBackingUp(false)
    }
  }

  /**
   * @description Validates the selected file and opens the confirmation modal.
   */
  const handleRestoreClick = () => {
    if (!restoreFile) {
      setError('Please select a backup file to restore.')
      return
    }
    setError(null)
    openRestoreConfirm()
  }

  /**
   * @description The core restore logic. Clears the database and repopulates it
   * from the selected JSON backup file.
   */
  const executeRestore = async () => {
    if (!restoreFile) return
    closeRestoreConfirm()
    setIsRestoring(true)

    const reader = new FileReader()
    reader.onload = async (event) => {
      try {
        const backupData: BackupData = JSON.parse(
          event.target?.result as string,
        )

        // Use a Dexie transaction to ensure atomicity (all or nothing)
        await db.transaction('rw', db.tables, async () => {
          let totalRecords = 0
          for (const tableName in backupData) {
            totalRecords += backupData[tableName].length
          }
          let processedRecords = 0

          // Clear all existing data and then repopulate
          for (const table of db.tables) {
            const tableName = table.name
            setRestoreMessage(`Clearing table: ${tableName}...`)
            await table.clear()

            let recordsToPut = backupData[tableName]
            if (recordsToPut && recordsToPut.length > 0) {
              setRestoreMessage(`Restoring table: ${tableName}...`)

              // Handle Base64 to Blob conversion for tables with files
              if (tablesWithFiles.includes(tableName)) {
                recordsToPut = recordsToPut.map((record) => {
                  if (record.file && record.file.base64) {
                    const blob = base64ToBlob(
                      record.file.base64,
                      record.file.type,
                    )
                    // Create a new File object
                    const restoredFile = new File([blob], record.name, {
                      type: record.file.type,
                    })
                    return { ...record, file: restoredFile }
                  }
                  return record
                })
              }

              // Use bulkPut to add all records from the backup
              await table.bulkPut(recordsToPut)
              processedRecords += recordsToPut.length
              setRestoreProgress((processedRecords / totalRecords) * 100)
            }
          }
        })
        setRestoreMessage('Restore complete! The application will now reload.')
        // Reload the page to ensure the application state reflects the restored data
        setTimeout(() => window.location.reload(), 2000)
      } catch (err: any) {
        console.error('Restore failed:', err)
        setError(
          `Restore failed: ${
            err.message || 'The backup file may be corrupted or invalid.'
          }`,
        )
        setIsRestoring(false)
      }
    }
    reader.readAsText(restoreFile)
  }

  return (
    <>
      <Modal opened={opened} onClose={handleClose} w={700} withCloseButton>
        <Stack p="sm">
          {error && (
            <Alert
              title="Error"
              color="red"
              icon={<Icon icon="tabler:alert-circle" />}
              withCloseButton
              onClose={() => setError(null)}
            >
              {error}
            </Alert>
          )}

          {/* Backup Section */}
          <Card withBorder p="lg" shadow="none">
            <Stack>
              <Title order={4}>Backup</Title>
              <Text size="sm">
                Create a full backup of all data. Keep this file in a safe
                place.
              </Text>
              <Button
                onClick={handleBackup}
                loading={isBackingUp}
                leftSection={<Icon icon="tabler:download" />}
                fullWidth
              >
                Download Backup File
              </Button>
            </Stack>
          </Card>

          {/* Restore Section */}
          <Card withBorder p="lg" shadow="none">
            <Stack>
              <Title order={4}>Restore</Title>
              <Alert
                color="orange"
                variant="light"
                icon={<Icon icon="tabler:alert-triangle" />}
              >
                <Text fw={500}>Warning:</Text>
                <Text size="sm">
                  Restoring from a backup will
                  <b> completely overwrite and replace</b> all of your current
                  data. This action cannot be undone.
                </Text>
              </Alert>
              <FileInput
                label="Select Backup File"
                placeholder="Click to select wa-crm-backup.json"
                accept=".json"
                value={restoreFile}
                onChange={setRestoreFile}
                clearable
              />
              <Button
                onClick={handleRestoreClick}
                disabled={!restoreFile || isRestoring}
                color="red"
                leftSection={<Icon icon="tabler:upload" />}
                fullWidth
              >
                Restore From File
              </Button>
            </Stack>
          </Card>
        </Stack>
      </Modal>

      {/* Confirmation Modal for Restore */}
      <Modal
        opened={showRestoreConfirm}
        onClose={closeRestoreConfirm}
        w={500}
        withCloseButton
      >
        <Stack p="md">
          <Title order={3} ta="center">
            Confirm Restore
          </Title>
          <Text ta="center">Are you absolutely sure you want to proceed?</Text>
          <Alert color="red" icon={<Icon icon="tabler:alert-octagon-filled" />}>
            <Text fw={700}>
              All of your existing data will be permanently deleted and replaced
              with the data from the backup file.
            </Text>
          </Alert>
          <Group justify="center" mt="lg">
            <Button variant="default" onClick={closeRestoreConfirm}>
              Cancel
            </Button>
            <Button color="red" onClick={executeRestore}>
              Yes, Delete and Restore
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Progress Overlay during restore */}
      <Modal opened={isRestoring && !error} onClose={() => {}} w={500}>
        <Stack align="center" p="xl">
          <Loader size="xl" />
          <Title order={4} mt="lg">
            {restoreMessage}
          </Title>
          <Progress value={restoreProgress} w="100%" striped animated mt="md" />
          <Text c="dimmed" size="sm">
            Please do not close this window.
          </Text>
        </Stack>
      </Modal>
    </>
  )
}

export default ModalBackupRestore
