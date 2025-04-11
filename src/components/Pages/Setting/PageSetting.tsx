import LayoutPage from '@/components/Layout/LayoutPage'
import { Setting } from '@/constants'
import { storage } from '@/libs/storage'
import { Group, Stack, Switch, Text, Title } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import React, { useEffect, useState } from 'react'

interface ExportColumn {
  key: string
  label: string
  checked: boolean
}

const PageSetting: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false)

  const initialColumns: ExportColumn[] = [
    { key: 'country', label: 'Country', checked: true },
    { key: 'phoneNumber', label: 'Phone Number', checked: true },
    { key: 'publicName', label: 'Public Name', checked: true },
    { key: 'savedName', label: 'Saved Name', checked: true },
    { key: 'isBlocked', label: 'Blocked Status', checked: true },
    { key: 'isBusiness', label: 'Business Status', checked: true },
    { key: 'isMyContact', label: 'My Contact', checked: true },
    { key: 'hasUnread', label: 'Has Unread', checked: true },
  ]

  // State untuk mengelola pengaturan kolom
  const [exportColumns, setExportColumns] = useState<Record<string, boolean>>(
    initialColumns.reduce(
      (acc, column) => ({
        ...acc,
        [column.key]: column.checked,
      }),
      {} as Record<string, boolean>,
    ),
  )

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

  const saveSettings = async (newColumns: Record<string, boolean>) => {
    setIsLoading(true)
    try {
      await storage.set(Setting.EXPORT_COLUMNS, newColumns)
      notifications.show({
        title: 'Success',
        message: 'Export settings updated',
        color: 'green',
        autoClose: 1500,
      })
    } catch (error) {
      console.error('Failed to save settings:', error)
      notifications.show({
        title: 'Error',
        message: 'Failed to update export settings',
        color: 'red',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSwitchChange = async (key: string, checked: boolean) => {
    const currentSelectedCount =
      Object.values(exportColumns).filter(Boolean).length
    if (!checked && currentSelectedCount <= 1) {
      alert('At least one column must be selected')
      return
    }

    const newColumns = { ...exportColumns, [key]: checked }
    setExportColumns(newColumns)
    await saveSettings(newColumns)
  }

  return (
    <LayoutPage>
      <Stack gap="md">
        <Title order={4}>Select Columns to Export</Title>
        <Text size="sm" c="gray">
          Choose which columns will be included in your exported files
        </Text>
        <Stack gap="md" pr={'lg'}>
          {initialColumns.map((column) => (
            <Group key={column.key} justify="space-between">
              <Text>{column.label}</Text>
              <Switch
                checked={exportColumns[column.key]}
                onChange={(event) =>
                  handleSwitchChange(column.key, event.currentTarget.checked)
                }
                disabled={isLoading}
              />
            </Group>
          ))}
        </Stack>
      </Stack>
    </LayoutPage>
  )
}

export default PageSetting
