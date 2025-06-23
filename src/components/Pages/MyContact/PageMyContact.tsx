// src/components/Pages/MyContact/PageMyContact.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import { Action } from '@/constants'
import useDataQuery from '@/hooks/useDataQuery'
import useLicense from '@/hooks/useLicense'
import type { Contact, Label } from '@/libs/db' // ++ MODIFIED: Imported the Label type.
import db from '@/libs/db'
import toast from '@/utils/toast'
import { postMessage } from '@/utils/util'
import { Icon } from '@iconify/react'
// ++ MODIFIED: Imported the Badge component.
import {
  ActionIcon,
  Badge,
  Group,
  Rating,
  ScrollArea,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import FileSaver from 'file-saver'
import _ from 'lodash'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React, { useMemo } from 'react'
import * as XLSX from 'xlsx'
import ModalAddLabelToContacts from './Modal/ModalAddLabelToContacts'
import ModalImportContacts from './Modal/ModalImportContacts'
import MyContactBulkActions from './MyContactBulkActions'
import MyContactToolbar from './MyContactToolbar'

const PageMyContact: React.FC = () => {
  const dataQuery = useDataQuery<Contact>({
    table: db.contacts,
    searchField: 'name',
  })
  const license = useLicense()
  const [
    openedModalAddLabel,
    { open: openModalAddLabel, close: closeModalAddLabel },
  ] = useDisclosure(false)
  const [
    openedModalImport,
    { open: openModalImport, close: closeModalImport },
  ] = useDisclosure(false)

  const handleImportComplete = () => {
    dataQuery.setPage(1)
    dataQuery.setSearch(dataQuery.search === '' ? ' ' : '')
    dataQuery.setSearch(dataQuery.search.trim())
  }

  const handleAddLabelToContacts = async (labelId: string | null) => {
    if (!labelId || dataQuery.selectedRecords.length === 0) {
      return
    }
    try {
      const label = await db.labels.get(Number(labelId))
      if (!label) throw new Error('Label not found')
      const contactNumbers = (dataQuery.selectedRecords as Contact[]).map(
        (contact) => contact.number,
      )
      const existingNumbers = new Set(label.numbers || [])
      contactNumbers.forEach((num) => {
        if (num) existingNumbers.add(num)
      })
      await db.labels.update(label.id, {
        numbers: Array.from(existingNumbers),
      })
      closeModalAddLabel()
      dataQuery.setSelectedRecords([])
    } catch (error) {
      console.error('Failed to add label to contacts:', error)
    }
  }

  const handleDelete = async (contact: Contact) => {
    if (contact.id) {
      const isConfirmed = confirm(
        'Are you sure you want to delete this contact and all its associated data? This action cannot be undone.',
      )
      if (isConfirmed) {
        try {
          await db.transaction(
            'rw',
            db.contacts,
            db.contactCustomFields,
            async () => {
              await db.contactCustomFields
                .where({ contactId: contact.id! })
                .delete()
              await db.contacts.delete(contact.id!)
            },
          )
        } catch (error) {
          console.error('Failed to delete contact or its custom fields:', error)
          toast.error('Failed to delete contact. Please try again.')
        }
      }
    }
  }

  const handleViewDetails = (contact: Contact) => {
    postMessage(Action.Window.GO_TO_CONTACT_INFO, {
      name: contact.name,
      number: contact.number,
    })
  }

  // ++ ADDED: useLiveQuery to fetch all labels.
  // This will be used to match labels to contacts.
  const allLabels =
    useLiveQuery(async () => {
      return await db.labels.toArray()
    }, []) || []

  const allCustomFields =
    useLiveQuery(async () => {
      return await db.customFields.orderBy('name').toArray()
    }, []) || []

  const allContactCustomFieldValues =
    useLiveQuery(async () => {
      return await db.contactCustomFields.toArray()
    }, []) || []

  // ++ MODIFIED: The useMemo hook is now updated to include label processing.
  const { processedData, dynamicColumns } = useMemo(() => {
    if (
      !dataQuery.data ||
      !allCustomFields ||
      !allContactCustomFieldValues ||
      !allLabels // Ensure labels are loaded
    ) {
      return { processedData: [], dynamicColumns: [] }
    }

    const customFieldMap = new Map(allCustomFields.map((cf) => [cf.id, cf]))

    // Map through the queried contact data.
    const newProcessedData = dataQuery.data.map((contact) => {
      // Process custom fields for the contact.
      const contactValues: Record<string, any> = {}
      const relevantValues = allContactCustomFieldValues.filter(
        (cfv) => cfv.contactId === contact.id,
      )
      relevantValues.forEach((cfv) => {
        const customField = customFieldMap.get(cfv.customFieldId)
        if (customField) {
          contactValues[`cf_${customField.id}`] = cfv.value
        }
      })

      // ++ ADDED: Find all labels that include the contact's number.
      const contactLabels = allLabels.filter(
        (label) =>
          label.numbers &&
          contact.number &&
          label.numbers.includes(contact.number),
      )

      // Return the enriched contact object including labels and custom fields.
      return { ...contact, ...contactValues, labels: contactLabels }
    })

    // Custom field column generation remains the same.
    const newDynamicColumns: DataTableColumn<Contact & Record<string, any>>[] =
      allCustomFields.map((cf) => ({
        accessor: `cf_${cf.id}` as any,
        title: cf.name,
        sortable: true,
        render: (record) => {
          const value = record[`cf_${cf.id}`]
          if (cf.type === 'password') {
            return <Text c="dimmed">********</Text>
          }
          if (cf.type === 'rating') {
            const ratingValue = typeof value === 'number' ? value : 0
            return <Rating value={ratingValue} readOnly />
          }
          if (cf.type === 'currency') {
            const config = cf.config || {}
            const symbol = config.currencySymbol || ''
            const separator = config.separator || ','
            let displayValue = 'N/A'
            const numericValue = parseFloat(value as string)
            if (!isNaN(numericValue)) {
              const parts = numericValue.toString().split('.')
              parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, separator)
              displayValue = `${symbol} ${parts.join('.')}`
            }
            return <Text>{displayValue}</Text>
          }
          if (value === null || typeof value === 'undefined')
            return <Text c="dimmed">N/A</Text>
          if (typeof value === 'boolean')
            return <Text>{value ? 'Yes' : 'No'}</Text>
          if (
            typeof value === 'string' &&
            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
          ) {
            try {
              return <Text>{new Date(value).toLocaleDateString()}</Text>
            } catch (e) {
              /* Fallback */
            }
          }
          if (value instanceof Date)
            return <Text>{value.toLocaleDateString()}</Text>
          return <Text truncate>{String(value)}</Text>
        },
        width: 150,
      }))
    return {
      processedData: newProcessedData,
      dynamicColumns: newDynamicColumns,
    }
    // ++ MODIFIED: Added `allLabels` to the dependency array.
  }, [dataQuery.data, allCustomFields, allContactCustomFieldValues, allLabels])

  // ++ MODIFIED: The `staticColumns` array now includes a "Labels" column.
  const staticColumns: DataTableColumn<
    Contact & Record<string, any> & { labels?: Label[] }
  >[] = [
    {
      accessor: 'name',
      title: 'Name',
      width: 180,
      sortable: true,
      ellipsis: true,
    },
    {
      accessor: 'number',
      title: 'Number',
      width: 150,
      sortable: true,
      ellipsis: true,
    },
    // ++ ADDED: New column definition for displaying labels.
    {
      accessor: 'labels',
      title: 'Labels',
      width: 250,
      render: (contact) => (
        <Group gap="xs" style={{ flexWrap: 'wrap' }}>
          {contact.labels?.map((label: Label) => (
            <Badge key={label.id} color={label.color || 'gray'} variant="light">
              {label.label}
            </Badge>
          ))}
        </Group>
      ),
    },
  ]

  const actionColumn: DataTableColumn<Contact & Record<string, any>> = {
    accessor: 'actions',
    title: 'Actions',
    textAlign: 'right',
    width: 100,
    render: (contact) => (
      <Group gap="xs" justify="flex-end" wrap="nowrap">
        <Tooltip label="View Details">
          <ActionIcon
            variant="subtle"
            color="blue"
            onClick={() => handleViewDetails(contact)}
          >
            <Icon icon="tabler:eye" />
          </ActionIcon>
        </Tooltip>
        <ActionIcon
          title="Delete Contact"
          color="red"
          variant="subtle"
          size={'sm'}
          onClick={() => handleDelete(contact)}
        >
          <Icon icon="tabler:trash" fontSize={20} />
        </ActionIcon>
      </Group>
    ),
  }

  const allColumns = useMemo(() => {
    return [...staticColumns, ...dynamicColumns, actionColumn]
  }, [staticColumns, dynamicColumns, actionColumn])

  // ++ MODIFIED: Increased layout width to accommodate the new "Labels" column.
  const layoutPageWidth = useMemo(() => {
    const baseWidth = 600 // Increased base width
    const dynamicColumnTotalWidth = dynamicColumns.length * 150
    const calculatedWidth = baseWidth + dynamicColumnTotalWidth
    return Math.min(Math.max(calculatedWidth, 850), 1600)
  }, [dynamicColumns.length])

  const handleExportData = (format: 'csv' | 'xlsx') => {
    if (!processedData.length) {
      toast.info('No data to export.')
      return
    }

    let dataForExport = processedData.map((record) => {
      const exportRecord: Record<string, any> = {}
      ;[...staticColumns, ...dynamicColumns].forEach((col) => {
        const accessorKey =
          typeof col.accessor === 'string' ? col.accessor : null
        if (accessorKey) {
          const columnTitle =
            typeof col.title === 'string' && col.title.trim() !== ''
              ? col.title
              : accessorKey

          // ++ ADDED: Special handling to format the 'labels' column for export.
          if (accessorKey === 'labels') {
            exportRecord[columnTitle] =
              record.labels?.map((l: Label) => l.label).join(', ') || ''
            return
          }

          let value = record[accessorKey]
          const customFieldDef = allCustomFields.find(
            (cf) => `cf_${cf.id}` === accessorKey,
          )

          if (customFieldDef && customFieldDef.type === 'password') {
            value = '********'
          } else if (value instanceof Date) {
            value = value.toLocaleDateString()
          } else if (typeof value === 'boolean') {
            value = value ? 'Yes' : 'No'
          } else if (value === null || typeof value === 'undefined') {
            value = ''
          }
          exportRecord[columnTitle] = value
        }
      })
      return exportRecord
    })

    if (license.isFree()) {
      dataForExport = dataForExport.map((item, index) =>
        index >= 10 ? _.mapValues(item, () => '********') : item,
      )
    }

    const filenameTimestamp = new Date()
      .toISOString()
      .slice(0, 10)
      .replace(/-/g, '')
    const filename = `contacts_${filenameTimestamp}`

    if (format === 'csv') {
      if (dataForExport.length === 0) return
      const headers = Object.keys(dataForExport[0] || {})
      const csvContent = [
        headers.join(','),
        ...dataForExport.map((row) =>
          headers.map((header) => String(row[header] ?? '')).join(','),
        ),
      ].join('\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      FileSaver.saveAs(blob, `${filename}.csv`)
    } else if (format === 'xlsx') {
      if (dataForExport.length === 0) return
      const worksheet = XLSX.utils.json_to_sheet(dataForExport)
      if (dataForExport.length > 0) {
        const colWidths = Object.keys(dataForExport[0]).map((key) => ({
          wch:
            Math.max(
              key.length,
              ...dataForExport.map((row) => String(row[key] ?? '').length),
            ) + 2,
        }))
        worksheet['!cols'] = colWidths
      }
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts')
      XLSX.writeFile(workbook, `${filename}.xlsx`)
    }
  }
  return (
    <LayoutPage title="Contacts" width={layoutPageWidth}>
      <Stack>
        <MyContactToolbar
          searchValue={dataQuery.search}
          onSearchChange={dataQuery.setSearch}
          onImport={openModalImport}
          onExport={handleExportData}
          isExportDisabled={processedData.length === 0}
        />
        <MyContactBulkActions
          selectedCount={dataQuery.selectedRecords.length}
          onAddLabel={openModalAddLabel}
          onDelete={dataQuery.handleDeleteSelectedContacts}
        />
        <ScrollArea style={{ flexGrow: 1 }}>
          <DataTable
            selectedRecords={dataQuery.selectedRecords}
            onSelectedRecordsChange={dataQuery.setSelectedRecords}
            records={processedData}
            columns={allColumns}
            totalRecords={dataQuery.totalRecords}
            recordsPerPage={dataQuery.pageSize}
            page={dataQuery.page}
            onPageChange={dataQuery.setPage}
            fetching={dataQuery.data === undefined}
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
            minHeight={300}
            noRecordsText="No contacts found"
            striped
            highlightOnHover
            withTableBorder
            borderRadius="sm"
            shadow="xs"
          />
        </ScrollArea>
      </Stack>
      <ModalAddLabelToContacts
        opened={openedModalAddLabel}
        onClose={closeModalAddLabel}
        onSubmit={handleAddLabelToContacts}
        totalContacts={dataQuery.selectedRecords.length}
      />
      <ModalImportContacts
        opened={openedModalImport}
        onClose={closeModalImport}
        onComplete={handleImportComplete}
      />
    </LayoutPage>
  )
}

export default PageMyContact
