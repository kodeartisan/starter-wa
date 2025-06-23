// src/components/Pages/Chatbot/PageChatbot.tsx
import MessageType from '@/components/Datatable/MessageType'
import LayoutPage from '@/components/Layout/LayoutPage'
import { Message } from '@/constants'
import useDataQuery from '@/hooks/useDataQuery'
import useLicense from '@/hooks/useLicense'
import db, { type Chatbot } from '@/libs/db'
import { showModalUpgrade, truncate } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Stack,
  Switch,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React, { useMemo, useState } from 'react'
import { When } from 'react-if'
import ModalCreateUpdateChatbot from './Modal/ModalCreateUpdateChatbot'

const PageChatbot: React.FC = () => {
  const dataQuery = useDataQuery<Chatbot>({
    table: db.chatbot,
    searchField: 'name',
    initialSort: { field: 'name', direction: 'asc' },
  })
  const [showModal, modalHandlers] = useDisclosure(false)
  const [editingRule, setEditingRule] = useState<Partial<Chatbot> | null>(null)
  const license = useLicense()

  const handleCreate = () => {
    if (license.isFree() && dataQuery.totalRecords >= 1) {
      showModalUpgrade()
      return
    }
    setEditingRule(null)
    modalHandlers.open()
  }

  const handleEdit = (rule: Chatbot) => {
    setEditingRule(rule)
    modalHandlers.open()
  }

  const handleClone = (rule: Chatbot) => {
    const { id, ...restOfRule } = rule
    const clonedRule = {
      ...restOfRule,
      name: `${rule.name} (Copy)`,
    }
    setEditingRule(clonedRule)
    modalHandlers.open()
  }

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this rule?')) {
      await db.chatbot.delete(id)
    }
  }

  const handleToggleEnable = async (rule: Chatbot) => {
    await db.chatbot.update(rule.id, { enabled: rule.enabled ? 0 : 1 })
  }

  const renderMessagePreview = (rule: Chatbot) => {
    const { type, message } = rule
    let content = 'No preview available'
    if (type === Message.TEXT && typeof message === 'string') {
      content = message
    } else if (
      (type === Message.IMAGE ||
        type === Message.VIDEO ||
        type === Message.FILE) &&
      typeof message === 'object' &&
      message !== null &&
      'caption' in message
    ) {
      content =
        (message as { caption?: string }).caption || `Media File (${type})`
    } else if (
      type === Message.LOCATION &&
      typeof message === 'object' &&
      message !== null &&
      'name' in message
    ) {
      content = (message as { name?: string }).name || 'Location'
    } else if (
      type === Message.POLL &&
      typeof message === 'object' &&
      message !== null &&
      'name' in message
    ) {
      content = (message as { name: string }).name
    }
    return <Text truncate>{truncate(content, 60)}</Text>
  }

  const columns = useMemo<DataTableColumn<Chatbot>[]>(
    () => [
      {
        accessor: 'enabled',
        title: 'Status',
        width: 100,
        render: (rule) => (
          <Tooltip
            label={rule.enabled ? 'Rule is Active' : 'Rule is Inactive'}
            position="top"
          >
            <Switch
              checked={!!rule.enabled}
              onChange={() => handleToggleEnable(rule)}
              aria-label="Toggle rule status"
            />
          </Tooltip>
        ),
      },
      { accessor: 'name', title: 'Rule Name', sortable: true, width: 180 },
      {
        accessor: 'keywords',
        title: 'Keywords',
        render: (rule) => (
          <Group gap="xs" style={{ maxWidth: 250 }}>
            {rule.keywords.slice(0, 3).map((keyword) => (
              <Badge key={keyword} variant="light">
                {keyword}
              </Badge>
            ))}
            {rule.keywords.length > 3 && (
              <Badge variant="transparent">+{rule.keywords.length - 3}</Badge>
            )}
          </Group>
        ),
      },
      {
        accessor: 'type',
        title: 'Reply Type',
        width: 130,
        render: (rule) => <MessageType type={rule.type} />,
      },
      {
        accessor: 'message',
        title: 'Reply Content',
        render: renderMessagePreview,
      },
      {
        accessor: 'actions',
        title: 'Actions',
        textAlign: 'right',
        width: 120,
        render: (rule) => (
          <Group gap={4} justify="flex-end" wrap="nowrap">
            <Tooltip label="Edit Rule">
              <ActionIcon
                variant="subtle"
                color="blue"
                onClick={() => handleEdit(rule)}
              >
                <Icon icon="tabler:edit" />
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Clone Rule">
              <ActionIcon
                variant="subtle"
                color="teal"
                onClick={() => handleClone(rule)}
              >
                <Icon icon="tabler:copy" />
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Delete Rule">
              <ActionIcon
                variant="subtle"
                color="red"
                onClick={() => handleDelete(rule.id)}
              >
                <Icon icon="tabler:trash" />
              </ActionIcon>
            </Tooltip>
          </Group>
        ),
      },
    ],
    [],
  )

  return (
    <LayoutPage title="Automated Replies (Chatbot)" width={800}>
      <Stack>
        <Group justify="space-between">
          <TextInput
            placeholder="Search by rule name..."
            value={dataQuery.search}
            onChange={(e) => dataQuery.setSearch(e.currentTarget.value)}
            leftSection={<Icon icon="tabler:search" fontSize={16} />}
            size="sm"
          />
          <Button
            leftSection={<Icon icon="tabler:plus" fontSize={18} />}
            onClick={handleCreate}
            rightSection={
              // -- MODIFIED: Conditionally render the PRO badge when the user has reached the free limit.
              <When condition={license.isFree() && dataQuery.totalRecords >= 1}>
                <Badge size="sm" variant="filled" color="teal">
                  {' '}
                  PRO{' '}
                </Badge>
              </When>
            }
          >
            {' '}
            Create Rule{' '}
          </Button>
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
          minHeight={300}
          noRecordsText="No rules found. Click 'Create Rule' to start."
          striped
          highlightOnHover
          withTableBorder
          borderRadius="sm"
          shadow="xs"
        />
      </Stack>
      <ModalCreateUpdateChatbot
        opened={showModal}
        onClose={() => {
          modalHandlers.close()
          setEditingRule(null)
        }}
        data={editingRule}
      />
    </LayoutPage>
  )
}

export default PageChatbot
