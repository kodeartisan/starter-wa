// src/components/Pages/Tools/Modal/ModalNumberChecker.tsx
import ExcelUploader from '@/components/Input/ExcelUploader'
import Modal from '@/components/Modal/Modal'
// Import toast for user feedback
import toast from '@/utils/toast'
import { Icon } from '@iconify/react'
import {
  Badge,
  Button,
  Card,
  Collapse,
  Divider,
  Fieldset,
  Group,
  Menu,
  Progress,
  ScrollArea,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Textarea,
  Title,
} from '@mantine/core'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React, { useMemo, useState } from 'react'
import {
  useNumberChecker,
  type ValidationResult,
} from '../hooks/useNumberChecker'

interface Props {
  opened: boolean
  onClose: () => void
}

const ModalNumberChecker: React.FC<Props> = ({ opened, onClose }) => {
  const {
    isChecking,
    results,
    stats,
    startValidation,
    exportResults,
    resetChecker,
  } = useNumberChecker()
  const [manualNumbers, setManualNumbers] = useState('')
  const [showExcelUploader, setShowExcelUploader] = useState(false)

  // Handle closing the modal: also resets the checker state
  const handleClose = () => {
    resetChecker()
    setManualNumbers('')
    setShowExcelUploader(false)
    onClose()
  }

  // This function now handles validation for all numbers present in the textarea
  const handleStartChecking = () => {
    const numbers = manualNumbers
      .split('\n')
      .map((n) => n.trim().replace(/\D/g, ''))
      .filter(Boolean)

    if (numbers.length === 0) {
      return
    }
    startValidation(numbers)
  }

  // -- MODIFIED: This function now populates the textarea instead of starting the check directly --
  const handleImportFromExcel = (data: any[]) => {
    const numbersFromExcel = data
      .map((row) => row.number?.toString().trim().replace(/\D/g, ''))
      .filter(Boolean)

    if (numbersFromExcel.length === 0) {
      toast.error('No valid numbers found in the Excel file.')
      return
    }

    // Get existing numbers from the textarea to avoid duplicates
    const existingNumbers = manualNumbers.split('\n').filter(Boolean)
    // Combine and deduplicate using a Set
    const allUniqueNumbers = [
      ...new Set([...existingNumbers, ...numbersFromExcel]),
    ]

    // Update the textarea with the combined list
    setManualNumbers(allUniqueNumbers.join('\n'))

    // Provide feedback and hide the uploader
    toast.success(
      `${numbersFromExcel.length} numbers were imported into the textarea.`,
    )
    setShowExcelUploader(false)
  }

  // Memoize columns for the results table
  const columns = useMemo<DataTableColumn<ValidationResult>[]>(
    () => [
      { accessor: 'number', title: 'Number', sortable: true },
      {
        accessor: 'status',
        title: 'Status',
        sortable: true,
        render: ({ status }) => {
          const color =
            status === 'Valid'
              ? 'green'
              : status === 'Invalid'
                ? 'red'
                : status === 'Error'
                  ? 'orange'
                  : 'gray'
          return <Badge color={color}>{status}</Badge>
        },
      },
    ],
    [],
  )

  return (
    <Modal opened={opened} onClose={handleClose} w={700} withCloseButton>
      <ScrollArea h={600}>
        <Stack p="sm">
          <Stack gap={0} align="center">
            <Title order={3}>Number Checker</Title>
          </Stack>
          <Stack>
            <Fieldset legend={<Text fw={500}>Input Numbers</Text>}>
              {/* ++ MODIFIED: Added a 'description' prop to the Textarea for better user guidance. */}
              <Textarea
                description="Enter each phone number with its country code on a new line."
                value={manualNumbers}
                onChange={(e) => setManualNumbers(e.currentTarget.value)}
                disabled={isChecking}
                autosize
                minRows={8}
              />
              <Button
                fullWidth
                mt="md"
                onClick={handleStartChecking}
                disabled={isChecking || !manualNumbers.trim()}
              >
                {isChecking ? 'Checking...' : 'Start Checking'}
              </Button>
            </Fieldset>
            <Divider />
            <Switch
              label="Import from Excel"
              checked={showExcelUploader}
              onChange={(event) =>
                setShowExcelUploader(event.currentTarget.checked)
              }
            />
            <Collapse in={showExcelUploader}>
              {/* onConfirm now points to the modified handler */}
              <Fieldset legend="Import from Excel">
                <ExcelUploader
                  onConfirm={handleImportFromExcel}
                  onClose={() => setShowExcelUploader(false)}
                />
              </Fieldset>
            </Collapse>
          </Stack>

          {/* The results section remains the same */}
          {(isChecking || results.length > 0) && (
            <Stack>
              {isChecking && (
                <Progress
                  value={(stats.processed / stats.total) * 100}
                  animated
                  striped
                />
              )}
              <Text ta="center" c="dimmed">
                {isChecking
                  ? `Validating ${stats.processed} of ${stats.total} numbers...`
                  : `Validation complete. Processed ${stats.total} numbers.`}
              </Text>
              <SimpleGrid cols={3}>
                <Card withBorder shadow="none">
                  <Text ta="center" size="sm">
                    Total: {stats.total}
                  </Text>
                </Card>
                <Card withBorder shadow="none">
                  <Text ta="center" c="green" size="sm">
                    Valid: {stats.valid}
                  </Text>
                </Card>
                <Card withBorder shadow="none">
                  <Text ta="center" c="red" size="sm">
                    Invalid: {stats.invalid}
                  </Text>
                </Card>
              </SimpleGrid>
              <Group justify="space-between">
                <Menu shadow="md" disabled={isChecking}>
                  <Menu.Target>
                    <Button
                      leftSection={<Icon icon="tabler:download" />}
                      disabled={isChecking || results.length === 0}
                      variant="light"
                    >
                      Export Results
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>Export Format</Menu.Label>
                    <Menu.Item onClick={() => exportResults('csv', 'all')}>
                      All (CSV)
                    </Menu.Item>
                    <Menu.Item onClick={() => exportResults('csv', 'valid')}>
                      Valid Only (CSV)
                    </Menu.Item>
                    <Menu.Item onClick={() => exportResults('csv', 'invalid')}>
                      Invalid Only (CSV)
                    </Menu.Item>
                    <Menu.Divider />
                    <Menu.Item onClick={() => exportResults('xlsx', 'all')}>
                      All (Excel)
                    </Menu.Item>
                    <Menu.Item onClick={() => exportResults('xlsx', 'valid')}>
                      Valid Only (Excel)
                    </Menu.Item>
                    <Menu.Item onClick={() => exportResults('xlsx', 'invalid')}>
                      Invalid Only (Excel)
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
                {isChecking && (
                  <Button color="red" onClick={resetChecker} variant="light">
                    Stop
                  </Button>
                )}
              </Group>
              <DataTable
                records={results}
                columns={columns}
                withTableBorder
                borderRadius="sm"
                striped
                highlightOnHover
                minHeight={200}
                noRecordsText="No results yet."
                sortStatus={{ columnAccessor: 'number', direction: 'asc' }}
                onSortStatusChange={() => {
                  /* Sorting is handled visually, no state change needed */
                }}
              />
            </Stack>
          )}
        </Stack>
      </ScrollArea>
    </Modal>
  )
}

export default ModalNumberChecker
