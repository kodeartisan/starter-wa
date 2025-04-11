import MessageType from '@/components/Datatable/MessageType'
import LayoutPage from '@/components/Layout/LayoutPage'
import { BroadcastFile, Message } from '@/constants'
import useDataQuery from '@/hooks/useDataQuery'
import useLicense from '@/hooks/useLicense'
import db, { type BroadcastTemplate } from '@/libs/db'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import { ActionIcon, Button, Group, Stack, TextInput } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { DataTable } from 'mantine-datatable'
import ModalCreateUpdateTemplate from './ModalCreateUpdateTemplate'

const PageTemplate: React.FC = () => {
  const license = useLicense()
  const dataQuery = useDataQuery<BroadcastTemplate>({
    table: db.broadcastTemplates,
  })
  const [showModalCreateUpdate, modalCreateUpdate] = useDisclosure(false)

  const handleDelete = async (template: BroadcastTemplate) => {
    if (!confirm('Are you sure?')) return
    await db.broadcastTemplates.delete(template.id)
    await db.broadcastFiles
      .where({
        type: BroadcastFile.TEMPLATE,
        parentId: template.id,
      })
      .delete()
  }

  const handleCreateUpdate = () => {
    if (license.isFree() && dataQuery.totalRecords) {
      showModalUpgrade()
      return
    }
    modalCreateUpdate.toggle()
  }

  const renderMessage = (broadcastTemplate: BroadcastTemplate) => {
    const { message } = broadcastTemplate
    const type = {
      [Message.TEXT]: message,
      [Message.MEDIA]: message.caption,
      [Message.IMAGE]: message.caption,
      [Message.VIDEO]: message.caption,
      [Message.FILE]: message.caption,
      [Message.LOCATION]: message.name,
      [Message.POLL]: message.name,
      [Message.VCARD]: '-',
    }
    return type[broadcastTemplate.type]
  }

  return (
    <>
      <LayoutPage>
        <Stack gap={0}>
          <Group justify="space-between">
            <TextInput
              placeholder={`Search by ${dataQuery.searchField}...`}
              size="sm"
              value={dataQuery.search}
              onChange={(e) => dataQuery.setSearch(e.currentTarget.value)} // Debounced search
            />
            <Button
              size="xs"
              leftSection={<Icon icon="tabler:plus" fontSize={20} />}
              onClick={handleCreateUpdate}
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
              },
              {
                accessor: 'actions',
                title: '',
                textAlign: 'right',
                render: (template: BroadcastTemplate) => (
                  <Group gap={4} justify="right" wrap="nowrap">
                    <ActionIcon
                      color="red"
                      variant="subtle"
                      onClick={async () => await handleDelete(template)}
                    >
                      <Icon icon="tabler:trash" fontSize={22} />
                    </ActionIcon>
                  </Group>
                ),
              },
            ]}
          />
        </Stack>
      </LayoutPage>
      <ModalCreateUpdateTemplate
        opened={showModalCreateUpdate}
        onClose={modalCreateUpdate.toggle}
      />
    </>
  )
}

export default PageTemplate
