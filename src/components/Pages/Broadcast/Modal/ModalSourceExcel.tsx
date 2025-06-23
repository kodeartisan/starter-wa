// src/components/Pages/Broadcast/Modal/ModalSourceExcel.tsx
import Modal from '@/components/Modal/Modal'
import { Center, Stack, Title } from '@mantine/core'
import React from 'react'
// ++ ADDED: Import the new generic ExcelUploader component.
import ExcelUploader from '../../../Input/ExcelUploader'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (recipients: any[]) => void
}

const ModalSourceExcel: React.FC<Props> = ({ opened, onClose, onSubmit }) => {
  // ++ REFACTORED: All logic for file handling, parsing, and state management is now in ExcelUploader.

  // This handler receives the raw parsed data from the uploader and formats it
  // for the broadcast recipient list before passing it up to the parent.
  const handleConfirmUpload = (parsedData: any[]) => {
    const newRecipients = parsedData
      .map((item) => ({
        number: item.number?.toString(),
        name: item.name?.toString() || 'From Excel', // Provide a fallback name
        source: 'Excel',
      }))
      .filter((item) => item.number) // Ensure only items with a number are included

    if (newRecipients.length > 0) {
      onSubmit(newRecipients)
    }
    // No need to call onClose() here as the ExcelUploader's handleConfirmUpload already does.
  }

  return (
    <Modal opened={opened} onClose={onClose} withCloseButton w={500}>
      <Stack>
        <Center>
          <Title order={4}>Add Numbers From Excel</Title>
        </Center>
        {/* ++ REFACTORED: Render the generic ExcelUploader component. */}
        {/* Pass down the confirmation handler and the modal's close handler. */}
        <ExcelUploader onConfirm={handleConfirmUpload} onClose={onClose} />
      </Stack>
    </Modal>
  )
}

export default ModalSourceExcel
