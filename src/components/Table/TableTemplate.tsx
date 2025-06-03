// src/components/Table/TableTemplate.tsx
import MessageType from '@/components/Datatable/MessageType'
import { Media, Message } from '@/constants'
import useDataQuery from '@/hooks/useDataQuery'
import useLicense from '@/hooks/useLicense'
import db, { type BroadcastTemplate } from '@/libs/db'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Group,
  Stack,
  TextInput,
  Tooltip,
} from '@mantine/core' // Added Tooltip
import { useDisclosure } from '@mantine/hooks'
import { DataTable } from 'mantine-datatable'
import React, { useState } from 'react' // Import useState
import ModalCreateUpdateTemplate from '../Modal/ModalCreateUpdateTemplate'

const TableTemplate: React.FC = () => {
  const license = useLicense()
  const dataQuery = useDataQuery<BroadcastTemplate>({
    table: db.broadcastTemplates,
  })
  const [editingTemplate, setEditingTemplate] =
    useState<BroadcastTemplate | null>(null) // State for template being edited
  const [showModalCreateUpdate, modalCreateUpdate] = useDisclosure(false)

  const handleDelete = async (template: BroadcastTemplate) => {
    if (!confirm('Are you sure you want to delete this template?')) return
    await db.broadcastTemplates.delete(template.id)
    await db.media
      .where({ type: Media.BROADCAST_TEMPLATE, parentId: template.id })
      .delete()
    // Optionally, refresh dataQuery if it doesn't update automatically from live query
    // dataQuery.refresh(); // or similar method if available
  }

  const handleEdit = (template: BroadcastTemplate) => {
    setEditingTemplate(template)
    modalCreateUpdate.open()
  }

  const handleOpenCreateModal = () => {
    if (license.isFree() && dataQuery.totalRecords >= 1) {
      // Assuming free plan allows 1 template
      showModalUpgrade()
      return
    }
    setEditingTemplate(null) // Ensure no data is passed for create mode
    modalCreateUpdate.open()
  }

  const renderMessage = (broadcastTemplate: BroadcastTemplate) => {
    const { message } = broadcastTemplate
    // Ensure message is not null or undefined before accessing properties
    if (!message) return '-'

    const typeContent = {
      [Message.TEXT]:
        typeof message === 'string' ? message : JSON.stringify(message),
      [Message.MEDIA]: message.caption,
      [Message.IMAGE]: message.caption,
      [Message.VIDEO]: message.caption,
      [Message.FILE]: typeof message === 'string' ? message : message.caption, // Adjust if FILE message structure is different
      [Message.BUTTON]: message.title,
      [Message.LIST]: message.title,
      [Message.LOCATION]: message.name,
      [Message.POLL]: message.name,
      [Message.VCARD]: '-',
    }
    return typeContent[broadcastTemplate.type] || JSON.stringify(message)
  }

  return (
    <>
      <Stack gap={0} p={'md'}>
        <Group justify="space-between">
          <TextInput
            placeholder={`Search by ${dataQuery.searchField}...`}
            size="sm"
            value={dataQuery.search}
            onChange={(e) => dataQuery.setSearch(e.currentTarget.value)}
          />
          <Button
            size="xs"
            leftSection={<Icon icon="tabler:plus" fontSize={20} />}
            onClick={handleOpenCreateModal}
          >
            Add
          </Button>
        </Group>
        <DataTable
          records={dataQuery?.data}
          totalRecords={dataQuery?.totalRecords}
          recordsPerPage={dataQuery?.pageSize}
          page={dataQuery?.page}
          onPageChange={dataQuery?.setPage}
          columns={[
            { accessor: 'name' },
            {
              accessor: 'type',
              render: (record) => <MessageType type={record.type} />,
            },
            {
              accessor: 'message',
              title: 'Message',
              render: renderMessage,
              // Custom render to truncate or better display message object
              // render: (record) => <Text truncate>{typeof record.message === 'string' ? record.message : JSON.stringify(record.message)}</Text>
            },
            {
              accessor: 'actions',
              title: '',
              textAlign: 'right',
              render: (template: BroadcastTemplate) => (
                <Group gap={4} justify="right" wrap="nowrap">
                  <Tooltip label="Edit Template" position="top">
                    <ActionIcon
                      color="blue"
                      variant="subtle"
                      onClick={() => handleEdit(template)}
                    >
                      <Icon icon="tabler:edit" fontSize={22} />
                    </ActionIcon>
                  </Tooltip>
                  <Tooltip label="Delete Template" position="top">
                    <ActionIcon
                      color="red"
                      variant="subtle"
                      onClick={async () => await handleDelete(template)}
                    >
                      <Icon icon="tabler:trash" fontSize={22} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              ),
            },
          ]}
        />
      </Stack>
      <ModalCreateUpdateTemplate
        opened={showModalCreateUpdate}
        onClose={() => {
          modalCreateUpdate.close()
          setEditingTemplate(null) // Clear editing state when modal closes
        }}
        data={editingTemplate}
      />
    </>
  )
}

export default TableTemplate
