// src/components/Pages/Broadcast/Modal/ModalSourceExcel.tsx
import Modal from '@/components/Modal/Modal'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Center,
  FileInput,
  Group,
  ScrollArea,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core'
import FileSaver from 'file-saver'
import React, { useState } from 'react'
import * as XLSX from 'xlsx'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (recipients: any[]) => void
}

const ModalSourceExcel: React.FC<Props> = ({ opened, onClose, onSubmit }) => {
  const [parsedData, setParsedData] = useState<any[]>([])
  const [excelFile, setExcelFile] = useState<File | null>(null)

  const handleDownloadSample = () => {
    const sampleData = [{ number: '6281234567890', name: 'John Doe' }]
    const worksheet = XLSX.utils.json_to_sheet(sampleData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts')
    const excelBuffer = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    })
    const data = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8',
    })
    FileSaver.saveAs(data, 'sample_contacts.xlsx')
  }

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setParsedData([])
      setExcelFile(null)
      return
    }
    setExcelFile(file)
    const reader = new FileReader()
    reader.onload = (event) => {
      const data = new Uint8Array(event.target?.result as ArrayBuffer)
      const workbook = XLSX.read(data, { type: 'array' })
      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]
      const json = XLSX.utils.sheet_to_json(worksheet)
      setParsedData(json)
    }
    reader.readAsArrayBuffer(file)
  }

  const handleDeleteRow = (indexToRemove: number) => {
    // Add a confirmation dialog before deleting the row.
    if (window.confirm('Are you sure you want to remove this recipient?')) {
      setParsedData((currentData) =>
        currentData.filter((_, index) => index !== indexToRemove),
      )
    }
  }

  const handleConfirmUpload = () => {
    const newRecipients = parsedData
      .map((item) => ({
        number: item.number?.toString(),
        name: item.name?.toString() || 'From Excel',
        source: 'Excel',
      }))
      .filter((item) => item.number)

    if (newRecipients.length > 0) {
      onSubmit(newRecipients)
    }
    handleClose()
  }

  const handleClose = () => {
    setParsedData([])
    setExcelFile(null)
    onClose()
  }

  return (
    <>
      <Modal opened={opened} onClose={handleClose} withCloseButton w={500}>
        <Stack>
          <Center>
            <Title order={4}>Add Numbers From Excel</Title>
          </Center>
          <Text size="sm" c="dimmed" mt={-10} ta="center">
            File must contain 'number' and optionally a 'name' column.
          </Text>
          <Group justify="center">
            <Button
              variant="light"
              size="xs"
              onClick={handleDownloadSample}
              leftSection={<Icon icon="tabler:download" />}
            >
              Download Sample
            </Button>
          </Group>
          <FileInput
            placeholder="Choose Excel file"
            onChange={handleFileChange}
            accept=".xlsx, .xls, .csv"
            clearable
            value={excelFile}
          />
          {parsedData.length > 0 && (
            <>
              <Text size="sm" fw={500}>
                Data Preview:
              </Text>
              <ScrollArea
                h={200}
                style={{
                  border: '1px solid #dee2e6',
                  borderRadius: '4px',
                }}
              >
                <Table
                  striped
                  highlightOnHover
                  withTableBorder
                  withColumnBorders
                  fz="xs"
                >
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Number</Table.Th>
                      <Table.Th>Name</Table.Th>
                      <Table.Th></Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {parsedData.map((row, index) => (
                      <Table.Tr key={index}>
                        <Table.Td>{row.number}</Table.Td>
                        <Table.Td>{row.name}</Table.Td>
                        <Table.Td>
                          <ActionIcon
                            color="red"
                            variant="transparent"
                            onClick={() => handleDeleteRow(index)}
                          >
                            <Icon icon="tabler:trash" fontSize={16} />
                          </ActionIcon>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </ScrollArea>
            </>
          )}
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirmUpload}
              disabled={parsedData.length === 0}
            >
              Add {parsedData.length} Numbers
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}

export default ModalSourceExcel
