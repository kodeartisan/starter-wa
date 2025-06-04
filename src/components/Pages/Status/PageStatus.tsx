// src/components/Pages/Status/PageStatus.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import { Media, Status as StatusState, StatusType } from '@/constants'
import useDataQuery from '@/hooks/useDataQuery'
import db, { type Media as MediaRecord, type UserStatus } from '@/libs/db'
import waStatusAPI from '@/libs/wa/status'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  // Center, // No longer needed for custom empty state
  Group,
  LoadingOverlay,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React, { useState } from 'react'
import ModalCreateUpdateStatus from './Modal/ModalCreateUpdateStatus'

const PageStatus: React.FC = () => {
  const [showModalCreateUpdate, modalCreateUpdateHandlers] =
    useDisclosure(false)
  const [editingStatus, setEditingStatus] = useState<UserStatus | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const dataQuery = useDataQuery<UserStatus>({
    table: db.userStatuses,
    initialPageSize: 10,
    searchField: 'name',
    initialSort: { field: 'createdAt', direction: 'desc' },
  })

  const mediaFiles =
    useLiveQuery(async () => {
      if (!dataQuery.data || dataQuery.data.length === 0)
        return new Map<number, MediaRecord>()
      const mediaIds = dataQuery.data
        .filter(
          (status) =>
            (status.type === StatusType.IMAGE ||
              status.type === StatusType.VIDEO) &&
            (status.message as any)?.fileId,
        )
        .map((status) => (status.message as any).fileId as number)

      if (mediaIds.length === 0) return new Map<number, MediaRecord>()
      const mediaRecords = await db.media.where('id').anyOf(mediaIds).toArray()
      return new Map(mediaRecords.map((media) => [media.id, media]))
    }, [dataQuery.data]) || new Map<number, MediaRecord>()

  const handleCreateNew = () => {
    setEditingStatus(null)
    modalCreateUpdateHandlers.open()
  }

  const handleEdit = (status: UserStatus) => {
    setEditingStatus(status)
    modalCreateUpdateHandlers.open()
  }

  const handleDelete = async (statusId: number) => {
    if (confirm('Are you sure you want to delete this status?')) {
      setIsLoading(true)
      try {
        const statusToDelete = await db.userStatuses.get(statusId)
        if (
          statusToDelete &&
          (statusToDelete.type === StatusType.IMAGE ||
            statusToDelete.type === StatusType.VIDEO)
        ) {
          const fileId = (statusToDelete.message as any)?.fileId
          if (fileId) {
            await db.media.delete(fileId)
          }
        }
        await dataQuery._delete(statusId)
        alert('Status deleted.')
      } catch (error) {
        console.error('Failed to delete status:', error)
        alert('Could not delete status.')
      } finally {
        setIsLoading(false)
      }
    }
  }

  const handlePostStatus = async (status: UserStatus) => {
    if (!confirm('Are you sure you want to post this status to WhatsApp?'))
      return
    setIsLoading(true)
    try {
      let result
      if (status.type === StatusType.TEXT) {
        result = await waStatusAPI.sendTextStatus(status.message as string, {
          backgroundColor: status.backgroundColor,
          font: status.font,
        })
      } else if (
        (status.type === StatusType.IMAGE ||
          status.type === StatusType.VIDEO) &&
        (status.message as any)?.fileId
      ) {
        const media = mediaFiles.get((status.message as any).fileId)
        if (!media || !media.file) {
          throw new Error('Media file not found for this status.')
        }
        const caption = (status.message as { caption?: string })?.caption
        if (status.type === StatusType.IMAGE) {
          result = await waStatusAPI.sendImageStatus(media.file, { caption })
        } else {
          // VIDEO
          result = await waStatusAPI.sendVideoStatus(media.file, { caption })
        }
      } else {
        throw new Error('Invalid status type or missing media for posting.')
      }

      if (result && result.status === 'SUCCESS') {
        await db.userStatuses.update(status.id, { status: StatusState.POSTED })
        alert('Status posted successfully!')
      } else {
        alert(`Failed to post status: ${result?.error || 'Unknown error'}`)
      }
    } catch (error: any) {
      console.error('Error posting status:', error)
      alert(`Error posting status: ${error.message}`)
    } finally {
      setIsLoading(false)
    }
  }

  const columns: DataTableColumn<UserStatus>[] = [
    {
      accessor: 'name',
      title: 'Name',
      render: (status) => (
        <Text truncate>
          {status.name ||
            (status.type === StatusType.TEXT ? 'Text Status' : 'Media Status')}
        </Text>
      ),
      sortable: true,
      width: 180,
    },
    {
      accessor: 'type',
      title: 'Type',
      render: (status) => {
        let icon = 'tabler:file-text'
        let typeLabel = status.type.replace('_STATUS', '')
        if (status.type === StatusType.IMAGE) {
          icon = 'tabler:photo'
        } else if (status.type === StatusType.VIDEO) {
          icon = 'tabler:video'
        }
        return (
          <Group gap="xs" wrap="nowrap">
            <Icon icon={icon} fontSize={18} />
            <Text size="sm">{typeLabel}</Text>
          </Group>
        )
      },
      width: 130,
    },
    {
      accessor: 'message',
      title: 'Content',
      render: (status) => {
        if (status.type === StatusType.TEXT) {
          return (
            <Tooltip
              label={status.message as string}
              multiline
              w={220}
              withArrow
              position="top-start"
            >
              <Text truncate>{status.message as string}</Text>
            </Tooltip>
          )
        } else if (
          status.type === StatusType.IMAGE ||
          status.type === StatusType.VIDEO
        ) {
          const messageDetails = status.message as {
            caption?: string
            fileId?: number
          }
          return (
            <Text truncate>
              {messageDetails.caption ||
                (status.type === StatusType.IMAGE ? 'Image' : 'Video')}
            </Text>
          )
        }
        return <Text c="dimmed">N/A</Text>
      },
      ellipsis: true,
      width: 200,
    },
    {
      accessor: 'status',
      title: 'Status',
      render: (status) => (
        <Badge
          color={status.status === StatusState.POSTED ? 'green' : 'gray'}
          variant="light"
        >
          {status.status}
        </Badge>
      ),
      sortable: true,
      width: 100,
    },
    {
      accessor: 'actions',
      title: <Box mr="xs">Actions</Box>,
      textAlign: 'right',
      width: 120,
      render: (status: UserStatus) => (
        <Group gap={4} justify="flex-end" wrap="nowrap">
          <Tooltip label="Post to WhatsApp">
            <ActionIcon
              variant="subtle"
              color="teal"
              onClick={() => handlePostStatus(status)}
              disabled={isLoading || status.status === StatusState.POSTED}
            >
              <Icon icon="tabler:upload" fontSize={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Edit">
            <ActionIcon
              variant="subtle"
              color="blue"
              onClick={() => handleEdit(status)}
            >
              <Icon icon="tabler:edit" fontSize={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Delete">
            <ActionIcon
              variant="subtle"
              color="red"
              onClick={() => handleDelete(status.id)}
            >
              <Icon icon="tabler:trash" fontSize={18} />
            </ActionIcon>
          </Tooltip>
        </Group>
      ),
    },
  ]

  return (
    <LayoutPage title="My Status">
      <LoadingOverlay visible={isLoading || dataQuery.data === undefined} />
      <Stack style={{ height: '100%' }}>
        {' '}
        {/* Ensure Stack can manage height for flexGrow */}
        <Group justify="space-between" mb="md">
          <TextInput
            placeholder={`Search by ${dataQuery.searchField}...`}
            value={dataQuery.search}
            size="sm"
            onChange={(e) => dataQuery.setSearch(e.currentTarget.value)}
            leftSection={<Icon icon="tabler:search" fontSize={16} />}
          />
          <Button
            leftSection={<Icon icon="tabler:plus" />}
            onClick={handleCreateNew}
            size="xs"
          >
            Create Status
          </Button>
        </Group>
        <ScrollArea style={{ flexGrow: 1 }}>
          {' '}
          {/* Changed to flexGrow */}
          <DataTable
            records={dataQuery.data || []} // Ensure records is always an array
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
            minHeight={300} // Matched with PageMyContact
            withTableBorder
            borderRadius="sm"
            shadow="xs"
            striped
            highlightOnHover
            verticalAlign="top"
            noRecordsText="No statuses found yet. Click 'Create Status' to get started!" // Added noRecordsText
          />
        </ScrollArea>
      </Stack>
      <ModalCreateUpdateStatus
        opened={showModalCreateUpdate}
        onClose={modalCreateUpdateHandlers.close}
        data={editingStatus}
      />
    </LayoutPage>
  )
}

export default PageStatus
