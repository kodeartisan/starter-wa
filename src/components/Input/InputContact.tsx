import ModalSourceMyContact from '@/components/Modal/ModalSourceMyContact'
import ModalSourceSegmentation from '@/components/Modal/ModalSourceSegmentation'
import useLicense from '@/hooks/useLicense'
import { Icon } from '@iconify/react'
import {
  ActionIcon, // Import ActionIcon
  Button,
  FileInput,
  Group,
  Popover,
  ScrollArea,
  Stack,
  Table,
  TagsInput,
  Text,
  Tooltip,
} from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import FileSaver from 'file-saver'
import React, { useState } from 'react'
import { When } from 'react-if'
import * as XLSX from 'xlsx'

interface Props {
  form: UseFormReturnType<any>
  showSegmentation?: boolean
}

const InputContact: React.FC<Props> = ({ form, showSegmentation = true }) => {
  const license = useLicense()
  const [showModalSegmentation, modalSegmentation] = useDisclosure(false)
  const [showModalMyContact, modalMyContact] = useDisclosure(false)
  const [popoverOpened, setPopoverOpened] = useState(false)
  const [parsedData, setParsedData] = useState<any[]>([])
  const [excelFile, setExcelFile] = useState<File | null>(null)

  const handleAddNumbers = (newNumbers: (string | number)[]) => {
    const currentValues = form.values.numbers
    const uniqueNumbers = [
      ...new Set([...currentValues, ...newNumbers.map(String)]),
    ]
    form.setFieldValue('numbers', uniqueNumbers)
  }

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

  // ++ Fungsi baru untuk menghapus baris
  const handleDeleteRow = (indexToRemove: number) => {
    setParsedData((currentData) =>
      currentData.filter((_, index) => index !== indexToRemove),
    )
  }

  const handleConfirmUpload = () => {
    const newNumbers = parsedData
      .map((item) => item.number?.toString())
      .filter(Boolean)
    if (newNumbers.length > 0) {
      handleAddNumbers(newNumbers)
    }
    setPopoverOpened(false)
    setParsedData([])
    setExcelFile(null)
  }

  return (
    <>
      <TagsInput
        label={
          <Group justify="space-between" w={687}>
            <Text fw={500}>
              {' '}
              Numbers{' '}
              {form.values.numbers.length
                ? `(${form.values.numbers.length})`
                : ''}
            </Text>
            <Group mb={6}>
              <Tooltip label="Input from my contact" position="top">
                <Button
                  size={'compact-sm'}
                  variant="outline"
                  onClick={() => {
                    modalMyContact.toggle()
                  }}
                >
                  <Icon icon={'tabler:address-book'} fontSize={26} />
                </Button>
              </Tooltip>
              <Popover
                opened={popoverOpened}
                onChange={setPopoverOpened}
                withArrow
                shadow="md"
                position="bottom-end"
              >
                <Popover.Target>
                  <Tooltip label="Upload excel" position="top">
                    <Button
                      size={'compact-sm'}
                      variant="outline"
                      onClick={() => setPopoverOpened((o) => !o)}
                    >
                      <Icon icon={'tabler:file-type-xls'} fontSize={24} />
                    </Button>
                  </Tooltip>
                </Popover.Target>
                <Popover.Dropdown w={350}>
                  <Stack>
                    <Text size="sm" fw={500}>
                      {' '}
                      Upload Excel File{' '}
                    </Text>
                    <Text size="xs" c="dimmed" mt={-10}>
                      {' '}
                      File must contain a 'number' column.{' '}
                    </Text>
                    <Button
                      variant="light"
                      size="xs"
                      onClick={handleDownloadSample}
                      leftSection={<Icon icon="tabler:download" />}
                    >
                      {' '}
                      Download Sample{' '}
                    </Button>
                    <FileInput
                      placeholder="Choose file"
                      onChange={handleFileChange}
                      accept=".xlsx, .xls, .csv"
                      clearable
                      value={excelFile}
                    />
                    {parsedData.length > 0 && (
                      <>
                        <Text size="sm">Data Preview:</Text>
                        <ScrollArea h={150}>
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
                              {parsedData.map(
                                (
                                  row,
                                  index, // Tidak lagi menggunakan .slice(0,10) agar semua data terlihat dan bisa dihapus
                                ) => (
                                  <Table.Tr key={index}>
                                    <Table.Td>{row.number}</Table.Td>
                                    <Table.Td>{row.name}</Table.Td>
                                    <Table.Td>
                                      <ActionIcon
                                        color="red"
                                        variant="transparent"
                                        onClick={() => handleDeleteRow(index)} // Aksi hapus
                                      >
                                        <Icon
                                          icon="tabler:trash"
                                          fontSize={16}
                                        />
                                      </ActionIcon>
                                    </Table.Td>
                                  </Table.Tr>
                                ),
                              )}
                            </Table.Tbody>
                          </Table>
                        </ScrollArea>
                        <Button
                          onClick={handleConfirmUpload}
                          size="sm"
                          disabled={parsedData.length === 0} // Nonaktifkan jika tidak ada data
                        >
                          {' '}
                          Add {parsedData.length} Numbers{' '}
                        </Button>
                      </>
                    )}
                  </Stack>
                </Popover.Dropdown>
              </Popover>
              <When condition={showSegmentation}>
                <Tooltip label="Input from segmentation" position="top">
                  <Button
                    size={'compact-sm'}
                    variant="outline"
                    onClick={() => modalSegmentation.toggle()}
                  >
                    <Icon icon={'tabler:filter'} fontSize={24} />
                  </Button>
                </Tooltip>
              </When>
            </Group>
          </Group>
        }
        placeholder="Number with country code, Press Enter to submit"
        {...form.getInputProps('numbers')}
        clearable
      />
      <ModalSourceSegmentation
        opened={showModalSegmentation}
        onClose={modalSegmentation.close}
        type="contact"
        onSubmit={handleAddNumbers}
      />
      <ModalSourceMyContact
        opened={showModalMyContact}
        onClose={modalMyContact.close}
        onSubmit={handleAddNumbers}
      />
    </>
  )
}

export default InputContact
