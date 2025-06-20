// src/components/Pages/Settings/Modal/ModalExportSettings.tsx
import Modal from '@/components/Modal/Modal'
import { Setting } from '@/constants'
import { storage } from '@/libs/storage'
import toast from '@/utils/toast'
import { Group, Stack, Switch, Text, Title } from '@mantine/core'
import React, { useEffect, useState } from 'react'

// Interface to define the structure for an export column setting.
interface ExportColumn {
  key: string
  label: string
  checked: boolean
}

// Interface for the component's props, expecting modal state controllers.
interface Props {
  opened: boolean
  onClose: () => void
}

/**
 * @component ModalExportSettings
 * @description A modal component for users to configure which columns should be included in data exports.
 * @param {boolean} opened - Controls the visibility of the modal.
 * @param {function} onClose - Callback to close the modal.
 */
const ModalExportSettings: React.FC<Props> = ({ opened, onClose }) => {
  // State to handle loading indicator during save operations.
  const [isLoading, setIsLoading] = useState(false)

  // Defines the default and available columns for export.
  const initialColumns: ExportColumn[] = [
    { key: 'phoneNumber', label: 'Phone Number', checked: true },
    { key: 'publicName', label: 'Public Name', checked: true },
    { key: 'savedName', label: 'Saved Name', checked: true },
    { key: 'isBlocked', label: 'Blocked Status', checked: true },
    { key: 'isBusiness', label: 'Business Status', checked: true },
    { key: 'isMyContact', label: 'My Contact', checked: true },
  ]

  // State to hold the current selection status of each column.
  const [exportColumns, setExportColumns] = useState<Record<string, boolean>>(
    initialColumns.reduce(
      (acc, column) => ({ ...acc, [column.key]: column.checked }),
      {} as Record<string, boolean>,
    ),
  )

  // useEffect to load saved settings from storage when the modal is opened.
  useEffect(() => {
    const loadSettings = async () => {
      const savedColumns = await storage.get<Record<string, boolean>>(
        Setting.EXPORT_COLUMNS,
      )
      if (savedColumns) {
        setExportColumns(savedColumns)
      }
    }
    loadSettings().catch(console.error)
  }, [])

  // Function to save the current settings to storage.
  const saveSettings = async (newColumns: Record<string, boolean>) => {
    setIsLoading(true)
    try {
      await storage.set(Setting.EXPORT_COLUMNS, newColumns)
    } catch (error) {
      console.error('Failed to save settings:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Handles the change event for each switch.
  const handleSwitchChange = async (key: string, checked: boolean) => {
    const currentSelectedCount =
      Object.values(exportColumns).filter(Boolean).length

    // Enforce that at least one column must always be selected.
    if (!checked && currentSelectedCount <= 1) {
      // -- MODIFIED: Replaced alert with a toast notification.
      toast.error('At least one column must be selected')
      return
    }

    const newColumns = { ...exportColumns, [key]: checked }
    setExportColumns(newColumns)
    await saveSettings(newColumns)
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack p={'md'}>
        <Title order={4}>Export Column Settings</Title>
        <Text size="sm" c="dimmed">
          Choose which columns will be included in your exported files.
        </Text>
        <Stack gap="md" mt="md" pr={'lg'}>
          {initialColumns.map((column) => (
            <Group key={column.key} justify="space-between">
              <Text>{column.label}</Text>
              <Switch
                checked={exportColumns[column.key] ?? false}
                onChange={(event) =>
                  handleSwitchChange(column.key, event.currentTarget.checked)
                }
                disabled={isLoading}
                aria-label={`Toggle ${column.label}`}
              />
            </Group>
          ))}
        </Stack>
      </Stack>
    </Modal>
  )
}

export default ModalExportSettings
