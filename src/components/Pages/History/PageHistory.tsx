import MessageType from '@/components/Datatable/MessageType'
import LayoutPage from '@/components/Layout/LayoutPage'
import { BroadcastFile, Status } from '@/constants'
import useBroadcast from '@/hooks/useBroadcast'
import useDataQuery from '@/hooks/useDataQuery'
import useLicense from '@/hooks/useLicense'
import db, { type Broadcast } from '@/libs/db'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import { ActionIcon, Group, Loader, Stack, Text, Tooltip } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import dayjs from 'dayjs'
import { useLiveQuery } from 'dexie-react-hooks'
import FileSaver from 'file-saver'
import _ from 'lodash'
import { DataTable } from 'mantine-datatable'
import React, { useState } from 'react'
import { When } from 'react-if'
import ModalDetailHistory from './ModalDetailHistory'

const PageHistory: React.FC = () => {
  const license = useLicense()
  const broadcast = useBroadcast()
  const dataQuery = useDataQuery({
    table: db.broadcasts,
    initialPageSize: 10,
  })
  const [selectedBroadcast, setSelectedBroadcast] = useState<Broadcast | null>(
    null,
  )
  const [showModalDetail, modalDetail] = useDisclosure(false)

  const contacts = useLiveQuery(async () => {
    if (!dataQuery.data.length) return {}
    const ids = _.map(dataQuery.data, 'id')
    return (
      (await db.broadcastContacts.where('broadcastId').anyOf(ids).toArray()) ??
      []
    ).reduce((acc, item) => {
      if (!acc[item.broadcastId]) {
        acc[item.broadcastId] = []
      }
      acc[item.broadcastId].push(item)
      return acc
    }, {})
  }, [dataQuery.data])

  const handleDetail = (broadcast: Broadcast) => {
    setSelectedBroadcast(broadcast)
    modalDetail.toggle()
  }

  const handleCancel = async (broadcastId: number) => {
    await broadcast.cancel(broadcastId)
  }

  const getFilename = () => {
    const date = new Date()
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')

    return `${day}-${month}-${year}_${hours}-${minutes}.csv`
  }

  const handleExport = (broadcast: Broadcast) => {
    if (license.isFree()) {
      showModalUpgrade()
      return
    }
    const selectedContacts = contacts[broadcast.id] ?? []
    const filename = getFilename()
    const headers = ['number', 'status']
    const csvRows = selectedContacts.map((obj: any, index: number) => {
      const row = [index + 1].concat(
        headers.map((header) => {
          var value = obj[header]
          if (typeof value === 'boolean') {
            return value ? '✅' : '❌'
          }
          return value
        }),
      )
      return row.join(',')
    })

    let csvString = ['#'].concat(headers.map(_.snakeCase)).join(',') + '\n'

    csvString += csvRows.join('\n')

    const blob = new Blob([csvString], { type: 'text/csv' })
    FileSaver.saveAs(blob, filename)
  }

  const renderStatus = (record: any) => {
    const html = {
      [Status.RUNNING]: (
        <Group gap={2}>
          <Loader color="yellow" size={16} />
          <Text fw={500} c={'yellow'}>
            Running
          </Text>
        </Group>
      ),
      [Status.PENDING]: (
        <Group gap={0}>
          <ActionIcon variant="transparent">
            <Icon icon="tabler:clock" fontSize={18} />
          </ActionIcon>
          <Text fw={500}>Pending</Text>
        </Group>
      ),
      [Status.SUCCESS]: (
        <Group gap={0}>
          <ActionIcon variant="transparent" color="green">
            <Icon icon="tabler:checks" fontSize={18} />
          </ActionIcon>
          <Text fw={500} c={'green'}>
            Done
          </Text>
        </Group>
      ),
      [Status.CANCELLED]: (
        <Group gap={0}>
          <ActionIcon variant="transparent" color="red">
            <Icon icon="tabler:cancel" fontSize={18} />
          </ActionIcon>
          <Text fw={500} c={'red'}>
            Cancelled
          </Text>
        </Group>
      ),
      [Status.SCHEDULER]: (
        <Group gap={0}>
          <ActionIcon variant="transparent" color="dark">
            <Icon icon="tabler:logs" fontSize={18} />
          </ActionIcon>
          <Text fw={500}>In queue</Text>
        </Group>
      ),
    }

    return html[record.status]
  }

  const handleDelete = async (broadcastId: number) => {
    await db.broadcasts.delete(broadcastId)
    await db.broadcastContacts
      .where({
        broadcastId,
      })
      .delete()
    await db.broadcastFiles
      .where({
        type: BroadcastFile.BROADCAST,
        parentId: broadcastId,
      })
      .delete()
  }

  const renderTotal = (record: any) => {
    const selectedContacts = contacts[record.id] ?? []
    const total = selectedContacts?.length

    return (
      <Group gap={4}>
        <Icon icon={'tabler:users'} fontSize={18} />
        <Text fw={500}>{total}</Text>
      </Group>
    )
  }

  const renderSuccess = (record: any) => {
    const selectedContacts = contacts[record.id] ?? []

    const success = (
      selectedContacts?.filter(
        (contact: any) => contact?.status === Status.SUCCESS,
      ) ?? []
    ).length

    return (
      <Group gap={0}>
        <ActionIcon variant="transparent" color="green">
          <Icon icon="tabler:check" fontSize={18} />
        </ActionIcon>
        <Text> {success}</Text>
      </Group>
    )
  }

  const renderFailed = (record: any) => {
    const selectedContacts = contacts[record.id] ?? []
    const failed = (
      selectedContacts?.filter(
        (contact: any) => contact?.status === Status.FAILED,
      ) ?? []
    ).length
    return (
      <Group gap={0}>
        <ActionIcon variant="transparent" color="red">
          <Icon icon="tabler:x" fontSize={18} />
        </ActionIcon>
        <Text>{failed}</Text>
      </Group>
    )
  }

  const renderSentAt = (record: any) => {
    const selectedContacts = contacts[record.id] ?? []

    return (
      <Text>
        {selectedContacts[0]?.sendAt
          ? dayjs(selectedContacts[0].sendAt).format('DD/MM/YYYY HH:mm')
          : '-'}
      </Text>
    )
  }

  const renderScheduledAt = (record: any) => {
    const selectedContacts = contacts[record.id] ?? []

    return (
      <Text>
        {selectedContacts[0]?.scheduledAt
          ? dayjs(selectedContacts[0].scheduledAt).format('DD/MM/YYYY HH:mm')
          : '-'}
      </Text>
    )
  }

  const renderActions = (record: Broadcast) => {
    const selectedContacts = contacts[record.id] ?? []
    const failed = (
      selectedContacts?.filter(
        (contact: any) => contact?.status === Status.FAILED,
      ) ?? []
    ).length
    return (
      <Group gap={0}>
        <When condition={record.status === Status.RUNNING}>
          <Tooltip label="Cancel broadcast" position="top">
            <ActionIcon
              variant="transparent"
              color="red"
              onClick={() => handleCancel(record.id)}
            >
              <Icon icon="tabler:cancel" fontSize={20} />
            </ActionIcon>
          </Tooltip>
        </When>

        <Tooltip label="Detail" position="top">
          <ActionIcon
            variant="transparent"
            color="blue"
            onClick={() => handleDetail(record)}
          >
            <Icon icon="tabler:eye" fontSize={20} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Export" position="top">
          <ActionIcon
            variant="transparent"
            color="green"
            disabled={[Status.RUNNING, Status.SCHEDULER].includes(
              record.status,
            )}
            onClick={() => handleExport(record)}
          >
            <Icon icon="tabler:download" fontSize={20} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Delete" position="top">
          <ActionIcon
            variant="transparent"
            color="red"
            disabled={record.status === Status.RUNNING}
            onClick={async () => await handleDelete(record.id)}
          >
            <Icon icon="tabler:trash" fontSize={20} />
          </ActionIcon>
        </Tooltip>
      </Group>
    )
  }

  return (
    <>
      <LayoutPage>
        <Stack gap={0}>
          <DataTable
            records={dataQuery.data}
            totalRecords={dataQuery.totalRecords}
            recordsPerPage={dataQuery.pageSize}
            page={dataQuery.page}
            onPageChange={dataQuery.setPage}
            columns={[
              {
                accessor: 'type',
                render: (record) => <MessageType type={record.type} />,
              },
              {
                accessor: 'status',
                render: renderStatus,
              },
              {
                accessor: 'total',
                render: renderTotal,
              },
              {
                accessor: 'sentAt',
                render: renderSentAt,
              },
              {
                accessor: 'scheduledAt',
                render: renderScheduledAt,
              },

              {
                accessor: 'actions',
                title: '',
                render: renderActions,
              },
            ]}
          />
        </Stack>
      </LayoutPage>
      <ModalDetailHistory
        opened={showModalDetail}
        onClose={() => {
          setSelectedBroadcast(null)
          modalDetail.toggle()
        }}
        data={selectedBroadcast}
      />
    </>
  )
}

export default PageHistory
