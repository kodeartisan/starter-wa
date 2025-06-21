// src/components/Pages/MyContact/Modal/ModalImportContacts.tsx
import Modal from '@/components/Modal/Modal'
// ++ ADDED: Import useLicense hook and showModalUpgrade utility.
import useLicense from '@/hooks/useLicense'
import db, { type Contact, type CustomField } from '@/libs/db'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  Alert,
  Box,
  Button,
  Center,
  FileInput,
  Group,
  Loader,
  Progress,
  ScrollArea,
  Select,
  Stack,
  Stepper,
  Text,
  Title,
} from '@mantine/core'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useMemo, useState } from 'react'
import * as XLSX from 'xlsx'

interface Props {
  opened: boolean
  onClose: () => void
  onComplete: () => void
}

const ModalImportContacts: React.FC<Props> = ({
  opened,
  onClose,
  onComplete,
}) => {
  // ++ ADDED: Initialize license hook to check user's plan.
  const license = useLicense()
  // Component state management
  const [activeStep, setActiveStep] = useState(0)
  const [file, setFile] = useState<File | null>(null)
  const [fileHeaders, setFileHeaders] = useState<string[]>([])
  const [fileData, setFileData] = useState<any[]>([])
  const [isParsing, setIsParsing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Mapping state: maps file header to CRM field key ('number', 'name', or 'cf_ID')
  const [mapping, setMapping] = useState<Record<string, string>>({})
  // Import process state
  const [isImporting, setIsImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [importLog, setImportLog] = useState<string[]>([])
  // Fetch all custom fields from the database to use in mapping
  const customFields = useLiveQuery(() => db.customFields.toArray(), [])
  // Memoize CRM fields for the mapping select dropdown
  const crmFieldOptions = useMemo(() => {
    const staticFields = [
      { value: 'number', label: 'Contact Number' },
      { value: 'name', label: 'Contact Name' },
    ]
    const dynamicFields =
      customFields?.map((cf: CustomField) => ({
        value: `cf_${cf.id}`, // Custom field identifier
        label: `Custom: ${cf.name}`,
      })) || []
    return [
      { group: 'Standard Fields', items: staticFields },
      { group: 'Custom Fields', items: dynamicFields },
    ]
  }, [customFields])

  // Reset all component state to initial values
  const resetState = () => {
    setActiveStep(0)
    setFile(null)
    setFileHeaders([])
    setFileData([])
    setIsParsing(false)
    setError(null)
    setMapping({})
    setIsImporting(false)
    setImportProgress(0)
    setImportLog([])
  }
  // Handle modal close event
  const handleClose = () => {
    resetState()
    onClose()
  }

  // Function to download a sample XLSX file for users
  const handleDownloadSample = () => {
    const sampleData = [
      {
        number: '12025550101',
        name: 'John Doe',
        'Deal Value': 1500,
        'Lead Status': 'Qualified',
      },
      {
        number: '442079460002',
        name: 'Jane Smith',
        'Deal Value': 800,
        'Lead Status': 'New',
      },
    ]
    const worksheet = XLSX.utils.json_to_sheet(sampleData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts')
    XLSX.writeFile(workbook, 'sample_contacts_import.xlsx')
  }

  // Parse the uploaded file (XLSX or CSV)
  const handleFileParse = () => {
    if (!file) {
      setError('Please select a file first.')
      return
    }
    setIsParsing(true)
    setError(null)
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const json: any[] = XLSX.utils.sheet_to_json(worksheet)
        if (json.length === 0) {
          setError('The file is empty or has an invalid format.')
          setIsParsing(false)
          return
        }
        // Store headers and data, then move to the next step
        setFileHeaders(Object.keys(json[0]))
        setFileData(json)
        setActiveStep(1)
      } catch (e: any) {
        setError(`Failed to parse file: ${e.message}`)
      } finally {
        setIsParsing(false)
      }
    }
    reader.readAsArrayBuffer(file)
  }

  // Validate the mapping before proceeding to import
  const handleGoToImportStep = () => {
    // 'number' field is mandatory for identifying contacts
    if (!Object.values(mapping).includes('number')) {
      setError('You must map a column to the "Contact Number" field.')
      return
    }
    setError(null)
    setActiveStep(2)
  }

  // The core import logic
  const handleStartImport = async () => {
    setIsImporting(true)
    setImportProgress(0)
    setImportLog([])

    // ++ ADDED: License and contact limit check for free users.
    if (license.isFree()) {
      const currentCount = await db.contacts.count()
      if (currentCount >= 5) {
        setError(
          'You have already reached the 5 contact limit for the free plan. Please upgrade to import more.',
        )
        showModalUpgrade()
        setIsImporting(false)
        return
      }

      const totalAfterImport = currentCount + fileData.length
      if (totalAfterImport > 5) {
        const canImport = 5 - currentCount
        setError(
          `This import would exceed the 5 contact limit. You can add ${canImport} more contact(s). Please upgrade for unlimited contacts.`,
        )
        showModalUpgrade()
        setIsImporting(false)
        return
      }
    }
    // -- END OF ADDED CODE

    const totalRecords = fileData.length
    const numberField = _.findKey(mapping, (v) => v === 'number')
    const nameField = _.findKey(mapping, (v) => v === 'name')
    const customFieldMapping = _.omitBy(
      mapping,
      (v) => v === 'name' || v === 'number',
    )
    for (let i = 0; i < totalRecords; i++) {
      const row = fileData[i]
      let contactNumber = row[numberField!]?.toString().replace(/\D/g, '')
      if (!contactNumber) {
        setImportLog((prev) => [
          ...prev,
          `Row ${i + 2}: Skipped - Contact number is missing.`,
        ])
        setImportProgress(((i + 1) / totalRecords) * 100)
        continue
      }
      const contactName = nameField ? row[nameField] : null
      try {
        await db.transaction(
          'rw',
          db.contacts,
          db.contactCustomFields,
          async () => {
            let contact = await db.contacts
              .where({ number: contactNumber })
              .first()
            let contactId: number
            if (contact) {
              // Contact exists, update if name is provided
              contactId = contact.id
              if (contactName && contact.name !== contactName) {
                await db.contacts.update(contactId, { name: contactName })
              }
            } else {
              // Contact does not exist, create it
              contactId = await db.contacts.add({
                number: contactNumber,
                name: contactName || contactNumber,
              })
            }
            // Process mapped custom fields
            for (const header of Object.keys(customFieldMapping)) {
              const cfKey = customFieldMapping[header] // e.g., 'cf_1'
              const customFieldId = parseInt(cfKey.replace('cf_', ''), 10)
              const value = row[header]
              if (value !== undefined && value !== null) {
                // Find if a value already exists for this contact + custom field
                const existingValue = await db.contactCustomFields
                  .where({ contactId, customFieldId })
                  .first()
                if (existingValue) {
                  await db.contactCustomFields.update(existingValue.id, {
                    value,
                  })
                } else {
                  await db.contactCustomFields.add({
                    contactId,
                    customFieldId,
                    value,
                  })
                }
              }
            }
          },
        )
      } catch (e: any) {
        setImportLog((prev) => [
          ...prev,
          `Row ${i + 2} (${contactNumber}): Error - ${e.message}`,
        ])
      } finally {
        setImportProgress(((i + 1) / totalRecords) * 100)
      }
    }
    setIsImporting(false)
    onComplete() // Callback to refresh the data grid
    setActiveStep(3)
  }

  return (
    <Modal opened={opened} onClose={handleClose} w={900} withCloseButton>
      <Stack p="sm">
        <Center>
          <Title order={3}>Import Contacts from File</Title>
        </Center>
        {error && (
          <Alert
            title="Error"
            color="red"
            icon={<Icon icon="tabler:alert-circle" />}
            withCloseButton
            onClose={() => setError(null)}
          >
            {error}
          </Alert>
        )}
        <Stepper active={activeStep} onStepClick={setActiveStep}>
          {/* Step 1: File Upload */}
          <Stepper.Step
            label="Upload File"
            description="Select a CSV or Excel file"
          >
            <Stack align="center" gap="lg" py="xl">
              <FileInput
                label="Contact File"
                placeholder="Choose file (.xlsx, .csv)"
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                w={400}
                value={file}
                onChange={setFile}
                clearable
              />
              <Group>
                <Button
                  variant="light"
                  size="xs"
                  onClick={handleDownloadSample}
                  leftSection={<Icon icon="tabler:download" />}
                >
                  {' '}
                  Download Sample File{' '}
                </Button>
                <Button
                  onClick={handleFileParse}
                  loading={isParsing}
                  disabled={!file}
                >
                  {' '}
                  Parse & Continue{' '}
                </Button>
              </Group>
            </Stack>
          </Stepper.Step>
          {/* Step 2: Column Mapping */}
          <Stepper.Step
            label="Map Columns"
            description="Match file columns to CRM fields"
          >
            <Stack py="md">
              <Text c="dimmed" size="sm">
                {' '}
                For each column in your file, select the corresponding CRM
                field. You must map the 'Contact Number' field to proceed.{' '}
              </Text>
              <ScrollArea h={300}>
                <Stack>
                  {fileHeaders.map((header) => (
                    <Group
                      key={header}
                      grow
                      preventGrowOverflow={false}
                      wrap="nowrap"
                    >
                      <Box w="45%">
                        <Text fw={500} truncate>
                          {' '}
                          {header}{' '}
                        </Text>
                        <Text size="xs" c="dimmed" truncate>
                          {' '}
                          Sample: {fileData[0]?.[header]}{' '}
                        </Text>
                      </Box>
                      <Icon icon="tabler:arrow-right" fontSize={20} />
                      <Select
                        placeholder="Select CRM Field"
                        data={crmFieldOptions}
                        value={mapping[header] || null}
                        onChange={(value) =>
                          setMapping((prev) => ({ ...prev, [header]: value! }))
                        }
                        searchable
                        clearable
                      />
                    </Group>
                  ))}
                </Stack>
              </ScrollArea>
              <Group justify="flex-end" mt="md">
                <Button variant="default" onClick={() => setActiveStep(0)}>
                  {' '}
                  Back{' '}
                </Button>
                <Button onClick={handleGoToImportStep}>Review Import</Button>
              </Group>
            </Stack>
          </Stepper.Step>
          {/* Step 3: Review and Import */}
          <Stepper.Step
            label="Confirm & Import"
            description="Review and start the import"
          >
            <Stack py="md">
              {isImporting ? (
                <Stack align="center" gap="md">
                  <Title order={4}>Importing in Progress...</Title>
                  <Progress
                    value={importProgress}
                    w="100%"
                    size="xl"
                    striped
                    animated
                  />
                  <Text>
                    {' '}
                    {Math.round(
                      (importProgress / 100) * fileData.length,
                    )} / {fileData.length} records processed{' '}
                  </Text>
                  <ScrollArea h={200} w="100%">
                    <Stack gap="xs">
                      {importLog.map((log, i) => (
                        <Text key={i} size="xs" c="dimmed">
                          {' '}
                          {log}{' '}
                        </Text>
                      ))}
                    </Stack>
                  </ScrollArea>
                </Stack>
              ) : (
                <>
                  <Text>
                    {' '}
                    You are about to import{' '}
                    <Text span fw={700}>
                      {' '}
                      {fileData.length}{' '}
                    </Text>{' '}
                    contacts. Existing contacts will be updated based on their
                    phone number. New contacts will be created.{' '}
                  </Text>
                  <Group justify="flex-end" mt="xl">
                    <Button variant="default" onClick={() => setActiveStep(1)}>
                      {' '}
                      Back to Mapping{' '}
                    </Button>
                    <Button
                      color="teal"
                      leftSection={<Icon icon="tabler:upload" />}
                      onClick={handleStartImport}
                      loading={isImporting}
                    >
                      {' '}
                      Start Import{' '}
                    </Button>
                  </Group>
                </>
              )}
            </Stack>
          </Stepper.Step>
          {/* Step 4: Complete */}
          <Stepper.Completed>
            <Center py="xl">
              <Stack align="center">
                <Icon
                  icon="tabler:circle-check-filled"
                  color="var(--mantine-color-teal-6)"
                  fontSize={60}
                />
                <Title order={3}>Import Complete!</Title>
                <Text c="dimmed" size="sm">
                  {' '}
                  {fileData.length - importLog.length} contacts were imported or
                  updated.{' '}
                </Text>
                {importLog.length > 0 && (
                  <Text c="dimmed" size="sm" color="red">
                    {' '}
                    {importLog.length} rows had errors.{' '}
                  </Text>
                )}
                <Button onClick={handleClose} mt="md">
                  {' '}
                  Close{' '}
                </Button>
              </Stack>
            </Center>
          </Stepper.Completed>
        </Stepper>
      </Stack>
    </Modal>
  )
}

export default ModalImportContacts
