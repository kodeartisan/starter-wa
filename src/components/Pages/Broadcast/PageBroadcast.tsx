// src/components/Pages/Broadcast/PageBroadcast.tsx
import MessageStatus from '@/components/Datatable/MessageStatus'
import MessageType from '@/components/Datatable/MessageType'
import LayoutPage from '@/components/Layout/LayoutPage'
import ModalDetailHistory from '@/components/Modal/ModalDetailHistory'
import { Media, Message, Status } from '@/constants'
import useBroadcast from '@/hooks/useBroadcast'
import useDataQuery from '@/hooks/useDataQuery'
import useLicense from '@/hooks/useLicense'
import type { Broadcast, BroadcastContact } from '@/libs/db'
import db from '@/libs/db'
import { truncate } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  LoadingOverlay,
  Menu,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import dayjs from 'dayjs'
import { useLiveQuery } from 'dexie-react-hooks'
import FileSaver from 'file-saver'
import _ from 'lodash'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React, { useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import ModalCreateBroadcast from './Modal/ModalCreateBroadcast'
import ModalFollowUpAction from './Modal/ModalFollowUpAction'

const PageBroadcast: React.FC = () => {
  const dataQuery = useDataQuery<Broadcast>({
    table: db.broadcasts,
    initialPageSize: 10,
    searchField: 'name',
    initialSort: { field: 'id', direction: 'desc' },
  })
  const broadcastHook = useBroadcast()
  const [showModalCreateBroadcast, modalCreateBroadcastHandlers] =
    useDisclosure(false)
  const [showModalDetailHistory, modalDetailHistoryHandlers] =
    useDisclosure(false)
  const [showModalFollowUp, modalFollowUpHandlers] = useDisclosure(false)
  const [followUpBroadcastData, setFollowUpBroadcastData] =
    useState<Broadcast | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [detailBroadcastData, setDetailBroadcastData] =
    useState<Broadcast | null>(null)
  // ++ START: MODIFIED - Update state definition to allow recipients array for resend/clone.
  const [cloneData, setCloneData] = useState<
    (Broadcast & { recipients?: any[] }) | null
  >(null)
  // ++ END: MODIFIED
  const allBroadcastContacts =
    useLiveQuery(() => db.broadcastContacts.toArray(), []) || []

  const license = useLicense()

  const handleFollowUpAction = (broadcast: Broadcast) => {
    setFollowUpBroadcastData(broadcast)
    modalFollowUpHandlers.open()
  }

  // ++ START: MODIFIED - The handler for a standard clone action.
  const handleClone = (broadcast: Broadcast) => {
    setCloneData(broadcast) // No recipients are passed, triggering the standard clone logic.
    modalCreateBroadcastHandlers.open()
  }
  // ++ END: MODIFIED

  // ++ START: ADDED - Handler to prepare data for resending only to failed contacts.
  const handleResendToFailed = async (broadcast: Broadcast) => {
    const failedRecipients = await db.broadcastContacts
      .where({ broadcastId: broadcast.id, status: Status.FAILED })
      .toArray()
    if (failedRecipients.length === 0) {
      alert('No failed recipients to resend to.')
      return
    }
    const recipients = failedRecipients.map((c) => ({
      number: c.number,
      name: c.name,
    }))
    // Pass the original broadcast data along with the specific list of failed recipients.
    // This will be handled by the create broadcast modal.
    setCloneData({ ...broadcast, recipients })
    modalCreateBroadcastHandlers.open()
  }
  // ++ END: ADDED

  const handleViewDetails = (broadcast: Broadcast) => {
    setDetailBroadcastData(broadcast)
    modalDetailHistoryHandlers.open()
  }

  const handleCancel = async (broadcastId: number) => {
    if (confirm('Are you sure you want to cancel this broadcast?')) {
      await broadcastHook.cancel(broadcastId)
    }
  }

  const handleDelete = async (broadcast: Broadcast) => {
    if (
      confirm(
        `Are you sure you want to delete broadcast "${
          broadcast.name || `ID ${broadcast.id}`
        }"? This will also delete all its recipient statuses and any associated media.`,
      )
    ) {
      try {
        await db.transaction(
          'rw',
          db.broadcasts,
          db.broadcastContacts,
          db.media,
          async () => {
            await db.broadcastContacts
              .where({ broadcastId: broadcast.id })
              .delete()
            await db.media
              .where({ parentId: broadcast.id, type: Media.BROADCAST })
              .delete()
            await db.broadcasts.delete(broadcast.id)
          },
        )
      } catch (error) {
        console.error('Failed to delete broadcast:', error)
        alert('Failed to delete broadcast.')
      }
    }
  }

  const handleExport = async (broadcast: Broadcast, format: 'csv' | 'xlsx') => {
    setIsExporting(true)
    try {
      const contacts = await db.broadcastContacts
        .where({ broadcastId: broadcast.id })
        .toArray()
      if (contacts.length === 0) {
        alert('No data to export.')
        return
      }
      // ++ MODIFIED: Handle mixed (contacts and groups) or group-only broadcasts in the export.
      let dataForExport = contacts.map((c: BroadcastContact) => {
        const isGroup = c.number.includes('@g.us')
        if (isGroup) {
          return {
            'Recipient Type': 'Group',
            'Group Name': c.name || c.number.split('@')[0],
            'Group ID': c.number,
            Status: c.status,
            'Sent At': c.sendAt
              ? dayjs(c.sendAt).format('YYYY-MM-DD HH:mm:ss')
              : '-',
            Error: c.error || '-',
          }
        } else {
          return {
            'Recipient Type': 'Contact',
            Name: c.name || '-',
            Number: c.number.split('@')[0],
            Status: c.status,
            'Sent At': c.sendAt
              ? dayjs(c.sendAt).format('YYYY-MM-DD HH:mm:ss')
              : '-',
            Error: c.error || '-',
          }
        }
      })

      if (license.isFree()) {
        //@ts-ignore
        dataForExport = dataForExport.map((item, index) =>
          index >= 10 ? _.mapValues(item, () => '********') : item,
        )
      }
      const filename = `broadcast_${
        broadcast.name || broadcast.id
      }_${new Date().toISOString().slice(0, 10)}`

      if (format === 'xlsx') {
        const worksheet = XLSX.utils.json_to_sheet(dataForExport)
        const workbook = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Broadcast Results')
        XLSX.writeFile(workbook, `${filename}.xlsx`)
      } else if (format === 'csv') {
        if (dataForExport.length === 0) return
        const headers = Object.keys(dataForExport[0] || {})
        const csvContent = [
          headers.join(','),
          ...dataForExport.map((row) =>
            headers
              .map(
                (header) =>
                  `"${String(row[header] ?? '').replace(/"/g, '""')}"`,
              )
              .join(','),
          ),
        ].join('\n')

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        FileSaver.saveAs(blob, `${filename}.csv`)
      }
    } catch (error) {
      console.error('Failed to export broadcast data:', error)
      alert('An error occurred during export.')
    } finally {
      setIsExporting(false)
    }
  }

  const renderMessagePreview = (broadcast: Broadcast) => {
    const { type, message } = broadcast
    if (!message) return 'N/A'
    switch (type) {
      case Message.TEXT:
        return typeof message === 'string' ? message : JSON.stringify(message)
      case Message.IMAGE:
      case Message.VIDEO:
      case Message.FILE:
        return (message as any).caption || `Media File (${type})`
      case Message.LOCATION:
        return (message as any).name || (message as any).address || 'Location'
      case Message.POLL:
        return (message as any).name || 'Poll'
      case Message.VCARD:
        return 'Contact Card'
      default:
        return `Unsupported type: ${type}`
    }
  }

  const getContactStats = (broadcastId: number) => {
    if (!allBroadcastContacts) {
      return {
        total: 0,
        success: 0,
        pending: 0,
        running: 0,
        failed: 0,
        scheduled: 0,
        cancelled: 0,
      }
    }
    const relevantContacts = allBroadcastContacts.filter(
      (c) => c.broadcastId === broadcastId,
    )
    const success = relevantContacts.filter(
      (c) => c.status === Status.SUCCESS,
    ).length
    const pending = relevantContacts.filter(
      (c) => c.status === Status.PENDING,
    ).length
    const running = relevantContacts.filter(
      (c) => c.status === Status.RUNNING,
    ).length
    const failed = relevantContacts.filter(
      (c) => c.status === Status.FAILED,
    ).length
    const scheduled = relevantContacts.filter(
      (c) => c.status === Status.SCHEDULER,
    ).length
    const cancelled = relevantContacts.filter(
      (c) => c.status === Status.CANCELLED,
    ).length
    return {
      total: relevantContacts.length,
      success,
      pending,
      running,
      failed,
      scheduled,
      cancelled,
    }
  }

  const columns = useMemo<DataTableColumn<Broadcast>[]>(
    () => [
      {
        accessor: 'name',
        title: 'Name',
        render: (broadcast) => <Text truncate>{broadcast.name || 'N/A'}</Text>,
        sortable: true,
        width: 150,
      },
      {
        accessor: 'type',
        title: 'Type',
        render: (broadcast) => <MessageType type={broadcast.type} />,
        width: 130,
      },
      {
        accessor: 'message',
        title: 'Content Preview',
        render: (broadcast) => (
          <Text truncate>{truncate(renderMessagePreview(broadcast), 50)}</Text>
        ),
        ellipsis: true,
      },
      {
        accessor: 'status',
        title: 'Status',
        render: (broadcast) => {
          const stats = getContactStats(broadcast.id)
          let overallError =
            broadcast.status === Status.FAILED ? 'Broadcast failed' : undefined
          if (!overallError && stats.failed > 0) {
            const firstFailedContact = allBroadcastContacts?.find(
              (c) =>
                c.broadcastId === broadcast.id &&
                c.status === Status.FAILED &&
                c.error,
            )
            overallError = firstFailedContact?.error || 'Some recipients failed'
          }
          return (
            <MessageStatus status={broadcast.status} error={overallError} />
          )
        },
        width: 150,
        sortable: true,
      },
      {
        accessor: 'stats',
        title: 'Recipients',
        render: (broadcast) => {
          const stats = getContactStats(broadcast.id)
          return (
            <Stack gap={2}>
              <Text size="xs">Total: {stats.total}</Text>
              {stats.success > 0 && (
                <Text size="xs" c="green">
                  {' '}
                  Success: {stats.success}{' '}
                </Text>
              )}
              {(stats.pending > 0 || stats.running > 0) && (
                <Text size="xs" c="yellow">
                  {' '}
                  In Progress: {stats.pending + stats.running}{' '}
                </Text>
              )}
              {stats.failed > 0 && (
                <Text size="xs" c="red">
                  {' '}
                  Failed: {stats.failed}{' '}
                </Text>
              )}
              {stats.cancelled > 0 && (
                <Text size="xs" c="gray">
                  {' '}
                  Cancelled: {stats.cancelled}{' '}
                </Text>
              )}
              {stats.scheduled > 0 && (
                <Text size="xs" c="blue">
                  {' '}
                  Scheduled: {stats.scheduled}{' '}
                </Text>
              )}
            </Stack>
          )
        },
        width: 150,
      },
      {
        accessor: 'actions',
        title: <Box mr="xs">Actions</Box>,
        textAlign: 'right',
        width: '0%',
        render: (broadcast) => {
          const stats = getContactStats(broadcast.id)
          return (
            <Group gap={4} justify="flex-end" wrap="nowrap">
              <Tooltip label="View Details">
                <ActionIcon
                  variant="subtle"
                  color="blue"
                  onClick={() => handleViewDetails(broadcast)}
                >
                  <Icon icon="tabler:eye" />
                </ActionIcon>
              </Tooltip>
              {[Status.SUCCESS, Status.FAILED, Status.CANCELLED].includes(
                broadcast.status,
              ) && (
                <Tooltip label="Create Follow-up Action">
                  <ActionIcon
                    variant="subtle"
                    color="grape"
                    onClick={() => handleFollowUpAction(broadcast)}
                  >
                    <Icon icon="tabler:automatic-gearbox" />
                  </ActionIcon>
                </Tooltip>
              )}
              {/* ++ START: ADDED - "Resend to Failed" action icon. */}
              {[Status.SUCCESS, Status.FAILED, Status.CANCELLED].includes(
                broadcast.status,
              ) &&
                stats.failed > 0 && (
                  <Tooltip label="Resend to Failed">
                    <ActionIcon
                      variant="subtle"
                      color="purple"
                      onClick={() => handleResendToFailed(broadcast)}
                    >
                      <Icon icon="tabler:send-off" />
                    </ActionIcon>
                  </Tooltip>
                )}
              {/* ++ END: ADDED */}
              {![Status.PENDING, Status.RUNNING].includes(broadcast.status) && (
                <Tooltip label="Clone Broadcast">
                  <ActionIcon
                    variant="subtle"
                    color="teal"
                    onClick={() => handleClone(broadcast)}
                  >
                    <Icon icon="tabler:copy" />
                  </ActionIcon>
                </Tooltip>
              )}
              <Menu shadow="md" position="left" withArrow>
                <Menu.Target>
                  <ActionIcon variant="subtle">
                    <Icon icon="tabler:download" />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item onClick={() => handleExport(broadcast, 'csv')}>
                    <Text>Export as CSV</Text>
                  </Menu.Item>
                  <Menu.Item onClick={() => handleExport(broadcast, 'xlsx')}>
                    <Text>Export as XLSX</Text>
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
              {[Status.PENDING, Status.RUNNING, Status.SCHEDULER].includes(
                broadcast.status,
              ) && (
                <Tooltip label="Cancel Broadcast">
                  <ActionIcon
                    variant="subtle"
                    color="orange"
                    onClick={() => handleCancel(broadcast.id)}
                  >
                    <Icon icon="tabler:player-stop" />
                  </ActionIcon>
                </Tooltip>
              )}
              {[
                Status.SUCCESS,
                Status.FAILED,
                Status.CANCELLED,
                Status.DRAFT,
              ].includes(broadcast.status) && (
                <Tooltip label="Delete Broadcast">
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    onClick={() => handleDelete(broadcast)}
                  >
                    <Icon icon="tabler:trash" />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
          )
        },
      },
    ],
    [allBroadcastContacts],
  )

  return (
    <LayoutPage title="Broadcast" width={900}>
      <Stack style={{ height: '100%' }}>
        <Group justify="space-between" mb="md">
          <TextInput
            placeholder={`Search by Name`}
            value={dataQuery.search}
            size="sm"
            onChange={(e) => dataQuery.setSearch(e.currentTarget.value)}
            leftSection={<Icon icon="tabler:search" fontSize={16} />}
          />
          <Group>
            <Button
              leftSection={<Icon icon="tabler:plus" fontSize={18} />}
              onClick={modalCreateBroadcastHandlers.toggle}
            >
              {' '}
              Create Broadcast{' '}
            </Button>
          </Group>
        </Group>
        <Box style={{ position: 'relative' }}>
          <LoadingOverlay
            visible={isExporting || dataQuery.data === undefined}
            zIndex={1000}
            overlayProps={{ radius: 'sm', blur: 2 }}
          />
          <DataTable
            records={dataQuery.data}
            columns={columns}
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
            minHeight={200}
            noRecordsText="No broadcasts found"
            striped
            highlightOnHover
            withTableBorder
            borderRadius="sm"
            shadow="xs"
            verticalAlign="top"
          />
        </Box>
      </Stack>
      {/* ++ START: MODIFIED - Pass cloneData and set up handlers to clear it on close/success. */}
      <ModalCreateBroadcast
        opened={showModalCreateBroadcast}
        onClose={() => {
          modalCreateBroadcastHandlers.close()
          setCloneData(null) // Clear clone/resend data when modal is closed.
        }}
        onSuccess={() => {
          modalCreateBroadcastHandlers.close()
          setCloneData(null) // Clear clone/resend data on success as well.
        }}
        cloneData={cloneData}
      />
      {/* ++ END: MODIFIED */}
      <ModalDetailHistory
        opened={showModalDetailHistory}
        onClose={modalDetailHistoryHandlers.close}
        data={detailBroadcastData}
      />
      <ModalFollowUpAction
        opened={showModalFollowUp}
        onClose={modalFollowUpHandlers.close}
        broadcast={followUpBroadcastData}
      />
    </LayoutPage>
  )
}

export default PageBroadcast
