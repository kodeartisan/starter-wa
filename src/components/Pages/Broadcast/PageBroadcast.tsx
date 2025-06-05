// src/components/Pages/Broadcast/PageBroadcast.tsx
import MessageStatus from '@/components/Datatable/MessageStatus'
import MessageType from '@/components/Datatable/MessageType'
import LayoutPage from '@/components/Layout/LayoutPage'
import ModalDetailHistory from '@/components/Modal/ModalDetailHistory'
import { Media, Message, Status } from '@/constants'
import useBroadcast from '@/hooks/useBroadcast'
import useDataQuery from '@/hooks/useDataQuery'
import type { Broadcast } from '@/libs/db'
import db from '@/libs/db'
import { goToBroadcastHistory, truncate } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  LoadingOverlay,
  Menu, // Import Menu
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React, { useMemo, useState } from 'react'
import ModalBroadcastContact from './Modal/ModalBroadcastContact'
import ModalBroadcastGroup from './Modal/ModalBroadcastGroup'

const PageBroadcast: React.FC = () => {
  const dataQuery = useDataQuery<Broadcast>({
    table: db.broadcasts,
    initialPageSize: 10,
    searchField: 'name', // Can also search by name now
    initialSort: { field: 'id', direction: 'desc' },
  })
  const broadcastHook = useBroadcast()

  const [showModalBroadcastContact, modalBroadcastContactHandlers] =
    useDisclosure(false)
  const [showModalBroadcastGroup, modalBroadcastGroupHandlers] =
    useDisclosure(false)
  const [showModalDetailHistory, modalDetailHistoryHandlers] =
    useDisclosure(false)

  const [detailBroadcastData, setDetailBroadcastData] =
    useState<Broadcast | null>(null)
  const allBroadcastContacts = useLiveQuery(
    () => db.broadcastContacts.toArray(),
    [],
  )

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
        `Are you sure you want to delete broadcast "${broadcast.name || `ID ${broadcast.id}`}"? This will also delete all its recipient statuses and any associated media.`,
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
    return {
      total: relevantContacts.length,
      success,
      pending,
      running,
      failed,
      scheduled,
    }
  }

  const columns = useMemo<DataTableColumn<Broadcast>[]>(
    () => [
      { accessor: 'id', title: 'ID', width: 70, sortable: true },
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
                  Success: {stats.success}
                </Text>
              )}
              {(stats.pending > 0 || stats.running > 0) && (
                <Text size="xs" c="yellow">
                  Pending/Running: {stats.pending + stats.running}
                </Text>
              )}
              {stats.failed > 0 && (
                <Text size="xs" c="red">
                  Failed: {stats.failed}
                </Text>
              )}
              {stats.scheduled > 0 && (
                <Text size="xs" c="blue">
                  Scheduled: {stats.scheduled}
                </Text>
              )}
            </Stack>
          )
        },
        width: 150,
      },
      {
        accessor: 'isScheduler',
        title: 'Scheduled',
        render: (broadcast) => (
          <Badge
            color={broadcast.isScheduler ? 'blue' : 'gray'}
            variant="light"
          >
            {broadcast.isScheduler ? 'Yes' : 'No'}
          </Badge>
        ),
        width: 100,
      },
      {
        accessor: 'actions',
        title: <Box mr="xs">Actions</Box>,
        textAlign: 'right',
        width: '0%',
        render: (broadcast) => (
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
        ),
      },
    ],
    [allBroadcastContacts],
  )

  return (
    <LayoutPage title="Broadcast" width={700}>
      <LoadingOverlay
        visible={dataQuery.data === undefined && !dataQuery.totalRecords}
      />
      <Stack style={{ height: '100%' }}>
        <Group justify="space-between" mb="md">
          <TextInput
            placeholder={`Search by Name or ID...`}
            value={dataQuery.search}
            size="sm"
            onChange={(e) => dataQuery.setSearch(e.currentTarget.value)}
            leftSection={<Icon icon="tabler:search" fontSize={16} />}
          />
          <Menu shadow="md" width={200}>
            <Menu.Target>
              <Button size="xs" leftSection={<Icon icon="tabler:plus" />}>
                Create Broadcast
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<Icon icon="tabler:user-plus" fontSize={18} />}
                onClick={modalBroadcastContactHandlers.open}
              >
                Contact
              </Menu.Item>
              <Menu.Item
                leftSection={<Icon icon="tabler:users-plus" fontSize={18} />}
                onClick={modalBroadcastGroupHandlers.open}
              >
                Group
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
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
          fetching={dataQuery.data === undefined}
          minHeight={200}
          noRecordsText="No broadcasts found"
          striped
          highlightOnHover
          withTableBorder
          borderRadius="sm"
          shadow="xs"
          verticalAlign="top"
        />
      </Stack>
      {/* Modals */}
      <ModalBroadcastContact
        opened={showModalBroadcastContact}
        onClose={modalBroadcastContactHandlers.close}
        onSuccess={() => {
          modalBroadcastContactHandlers.close()
        }}
      />
      {/* <ModalBroadcastGroup
        opened={showModalBroadcastGroup}
        onClose={modalBroadcastGroupHandlers.close}
        onSuccess={() => {
          modalBroadcastGroupHandlers.close()
          goToBroadcastHistory() // or dataQuery.setPage(1) to refresh current view
        }}
      /> */}
      <ModalDetailHistory
        opened={showModalDetailHistory}
        onClose={modalDetailHistoryHandlers.close}
        data={detailBroadcastData}
      />
    </LayoutPage>
  )
}

export default PageBroadcast
