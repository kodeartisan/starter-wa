// src/components/Pages/MyContact/Modal/ModalExportContacts.tsx
import Modal from '@/components/Modal/Modal'
// ++ ADDED: Import the new toast utility.
import toast from '@/utils/toast'
import {
  Button,
  Checkbox,
  Group,
  Radio,
  ScrollArea,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import React, { useEffect, useState } from 'react'

interface ColumnDefinition {
  key: string
  label: string
}

interface Props {
  opened: boolean
  onClose: () => void
  columns: ColumnDefinition[]
  onSubmit: (
    selectedColumns: Record<string, boolean>,
    format: 'csv' | 'xlsx',
  ) => void
}

const ModalExportContacts: React.FC<Props> = ({
  opened,
  onClose,
  columns,
  onSubmit,
}) => {
  const [selectedColumns, setSelectedColumns] = useState<
    Record<string, boolean>
  >({})
  const [exportFormat, setExportFormat] = useState<'csv' | 'xlsx'>('xlsx')

  useEffect(() => {
    if (opened) {
      const initialSelection = columns.reduce(
        (acc, col) => {
          acc[col.key] = true
          return acc
        },
        {} as Record<string, boolean>,
      )
      setSelectedColumns(initialSelection)
      setExportFormat('xlsx')
    }
  }, [opened, columns])

  const handleColumnChange = (key: string, checked: boolean) => {
    setSelectedColumns((prev) => ({ ...prev, [key]: checked }))
  }

  const handleSubmit = () => {
    const activeColumns = Object.entries(selectedColumns)
      .filter(([, isSelected]) => isSelected)
      .reduce(
        (acc, [key]) => {
          acc[key] = true
          return acc
        },
        {} as Record<string, boolean>,
      )
    // ++ MODIFIED: Replaced alert with a toast notification for validation.
    if (Object.keys(activeColumns).length === 0) {
      toast.error('Please select at least one column to export.')
      return
    }
    onSubmit(activeColumns, exportFormat)
    onClose()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={600} withCloseButton>
      <Stack>
        <Title order={3} ta="center">
          {' '}
          Export Contacts{' '}
        </Title>
        <Text fw={500}>Select Columns to Export:</Text>
        <ScrollArea h={250} type="auto">
          <Stack gap="xs">
            {columns.map((col) => (
              <Checkbox
                key={col.key}
                label={col.label}
                checked={selectedColumns[col.key] || false}
                onChange={(event) =>
                  handleColumnChange(col.key, event.currentTarget.checked)
                }
              />
            ))}
          </Stack>
        </ScrollArea>
        <Radio.Group
          name="exportFormat"
          label={<Text fw={500}>Select Export Format:</Text>}
          value={exportFormat}
          onChange={(value) => setExportFormat(value as 'csv' | 'xlsx')}
          mt="md"
        >
          <Group>
            <Radio value="xlsx" label="XLSX (Excel)" />
            <Radio value="csv" label="CSV" />
          </Group>
        </Radio.Group>
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Export</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalExportContacts
