// src/components/Pages/Broadcast/Modal/ModalSourceMyContacts.tsx
import Modal from '@/components/Modal/Modal'
import useDataQuery from '@/hooks/useDataQuery'
import type { Contact } from '@/libs/db'
import db from '@/libs/db'
import { Icon } from '@iconify/react'
import {
  Button,
  Center,
  Group,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React, { useMemo } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (recipients: any[]) => void
}

/**
 * @component ModalSourceMyContacts
 * @description A modal to select recipients from the main contact list (CRM).
 * It features a searchable and paginated table.
 */
const ModalSourceMyContacts: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
}) => {
  // Use the generic data query hook to handle fetching, searching, and selection for contacts.
  const dataQuery = useDataQuery<Contact>({
    table: db.contacts,
    searchField: 'name',
    initialSort: { field: 'name', direction: 'asc' },
  })

  // Memoize columns to prevent re-renders.
  const columns = useMemo<DataTableColumn<Contact>[]>(
    () => [
      { accessor: 'name', title: 'Name', sortable: true, ellipsis: true },
      { accessor: 'number', title: 'Number', sortable: true, ellipsis: true },
    ],
    [],
  )

  const handleSubmit = () => {
    // Format the selected contacts into the structure expected by the recipient manager.
    const finalRecipients = dataQuery.selectedRecords.map((contact) => ({
      number: contact.number,
      name: contact.name || contact.number, // Fallback to number if name is missing.
      source: 'My Contacts',
    }))

    if (finalRecipients.length > 0) {
      onSubmit(finalRecipients)
    }

    // Close the modal and reset local state.
    handleClose()
  }

  const handleClose = () => {
    dataQuery.setSelectedRecords([]) // Clear selection on close.
    dataQuery.setSearch('') // Clear search on close.
    onClose()
  }

  return (
    <>
      <Modal opened={opened} onClose={handleClose} withCloseButton w={700}>
        <Stack p="sm">
          <Center>
            <Title order={4}>Add Recipients from My Contacts</Title>
          </Center>

          <TextInput
            placeholder="Search contacts by name..."
            leftSection={<Icon icon="tabler:search" fontSize={16} />}
            value={dataQuery.search}
            onChange={(e) => dataQuery.setSearch(e.currentTarget.value)}
          />

          <DataTable
            height={400}
            records={dataQuery.data}
            columns={columns}
            selectedRecords={dataQuery.selectedRecords}
            onSelectedRecordsChange={dataQuery.setSelectedRecords}
            totalRecords={dataQuery.totalRecords}
            recordsPerPage={dataQuery.pageSize}
            page={dataQuery.page}
            onPageChange={dataQuery.setPage}
            sortStatus={
              dataQuery.sort
                ? {
                    columnAccessor: dataQuery.sort.field,
                    direction: dataQuery.sort.direction,
                  }
                : undefined
            }
            onSortStatusChange={(status) => {
              if (typeof status.columnAccessor === 'string') {
                dataQuery.toggleSort(status.columnAccessor)
              }
            }}
            fetching={dataQuery.data === undefined}
            noRecordsText="No contacts found."
            striped
            highlightOnHover
            withTableBorder
            borderRadius="sm"
          />

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={dataQuery.selectedRecords.length === 0}
            >
              Add {dataQuery.selectedRecords.length} Contact(s)
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}

export default ModalSourceMyContacts
