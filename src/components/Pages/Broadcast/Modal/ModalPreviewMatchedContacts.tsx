// src/components/Pages/Broadcast/Modal/ModalPreviewMatchedContacts.tsx
import Modal from '@/components/Modal/Modal'
import type { Contact } from '@/libs/db'
import { Center, ScrollArea, Stack, Title } from '@mantine/core'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React from 'react'

// Define the component's props interface
interface Props {
  opened: boolean
  onClose: () => void
  contacts: Contact[]
}

/**
 * @component ModalPreviewMatchedContacts
 * @description A modal to display a list of contacts that match a given segment's rules.
 * @param {boolean} opened - Controls the visibility of the modal.
 * @param {function} onClose - Callback to close the modal.
 * @param {Contact[]} contacts - The array of contact objects to display.
 */
const ModalPreviewMatchedContacts: React.FC<Props> = ({
  opened,
  onClose,
  contacts,
}) => {
  // Define the columns for the DataTable
  const columns: DataTableColumn<Contact>[] = [
    { accessor: 'name', title: 'Name', ellipsis: true },
    { accessor: 'number', title: 'Number', ellipsis: true },
  ]

  return (
    <Modal opened={opened} onClose={onClose} w={600} withCloseButton>
      <Stack p="sm">
        <Center>
          <Title order={4}>Preview Matched Contacts</Title>
        </Center>
        <ScrollArea h={400} mt="md">
          <DataTable
            records={contacts}
            columns={columns}
            minHeight={150}
            noRecordsText="No contacts match the current rules."
            withTableBorder
            striped
          />
        </ScrollArea>
      </Stack>
    </Modal>
  )
}

export default ModalPreviewMatchedContacts
