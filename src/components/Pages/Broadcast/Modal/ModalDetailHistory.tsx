import MessageStatus from '@/components/Datatable/MessageStatus'
import Modal from '@/components/Modal/Modal'
import type { Broadcast, BroadcastContact } from '@/libs/db'
import db from '@/libs/db'
import { Stack, Table } from '@mantine/core'
import dayjs from 'dayjs'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  data?: Broadcast | null
}

const ModalDetailHistory: React.FC<Props> = ({
  opened,
  onClose,
  data = null,
}: Props) => {
  const contacts = useLiveQuery(async () => {
    if (!data) return []
    return (
      (await db.broadcastContacts.where({ broadcastId: data.id }).toArray()) ??
      []
    )
  }, [data])

  const renderBody = (contact: BroadcastContact, index: number) => {
    return (
      <Table.Tr key={index}>
        <Table.Td>{contact.name || contact.number}</Table.Td>
        <Table.Td>
          <MessageStatus status={contact.status} error={contact.error} />
        </Table.Td>
        <Table.Td>
          {contact.sendAt
            ? dayjs(contact.sendAt).format('DD/MM/YYYY HH:mm')
            : '-'}
        </Table.Td>
      </Table.Tr>
    )
  }
  return (
    <Modal opened={opened} onClose={onClose} w={750} withCloseButton>
      <Stack>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Group</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Sent at</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{contacts?.map(renderBody)}</Table.Tbody>
        </Table>
      </Stack>
    </Modal>
  )
}

export default ModalDetailHistory
