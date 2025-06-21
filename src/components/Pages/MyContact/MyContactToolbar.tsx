// src/components/Pages/MyContact/MyContactToolbar.tsx
import { Icon } from '@iconify/react'
import { Button, Group, Menu, Text, TextInput } from '@mantine/core'
import React from 'react'

interface Props {
  searchValue: string
  onSearchChange: (value: string) => void
  onImport: () => void
  onExport: (format: 'csv' | 'xlsx') => void
  isExportDisabled: boolean
}

/**
 * @component MyContactToolbar
 * @description Renders the toolbar above the contacts list, including search, import, and export actions.
 * Extracted from PageMyContact to simplify the main page component.
 */
const MyContactToolbar: React.FC<Props> = ({
  searchValue,
  onSearchChange,
  onImport,
  onExport,
  isExportDisabled,
}) => {
  return (
    <Group justify="space-between">
      <TextInput
        placeholder="Search by name..."
        size="sm"
        value={searchValue}
        onChange={(e) => onSearchChange(e.currentTarget.value)}
        leftSection={<Icon icon="tabler:search" fontSize={16} />}
      />
      <Group>
        <Button
          leftSection={<Icon icon="tabler:upload" fontSize={18} />}
          onClick={onImport}
          variant="outline"
        >
          Import
        </Button>
        <Menu shadow="md" width={180}>
          <Menu.Target>
            <Button
              leftSection={<Icon icon="tabler:download" fontSize={18} />}
              disabled={isExportDisabled}
            >
              Export
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item
              onClick={() => onExport('csv')}
              leftSection={<Icon icon="tabler:file-type-csv" fontSize={18} />}
            >
              <Text fw={500}>Export as CSV</Text>
            </Menu.Item>
            <Menu.Item
              onClick={() => onExport('xlsx')}
              leftSection={<Icon icon="tabler:file-type-xls" fontSize={18} />}
            >
              <Text fw={500}>Export as XLSX</Text>
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>
    </Group>
  )
}

export default MyContactToolbar
