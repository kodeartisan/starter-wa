import LayoutPage from '@/components/Layout/LayoutPage'
import { Media, Message } from '@/constants'
import useWa from '@/hooks/useWa'
import type { QuickReply } from '@/libs/db'
import db from '@/libs/db'
import parse from '@/utils/parse'
import { truncate } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Stack,
  Text,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import React, { useState } from 'react'
import ModalCreateUpdateQuickReply from './ ModalCreateUpdateQuickReply'

const PageQuickReply: React.FC = () => {
  const wa = useWa()
  const quickReplies = useLiveQuery(() =>
    db.quickReplies.orderBy('name').toArray(),
  )
  const [showModalCreateUpdate, modalCreateUpdate] = useDisclosure(false)
  const [editingQuickReply, setEditingQuickReply] = useState<QuickReply | null>(
    null,
  )

  const actions = (quickReply: QuickReply, chat: any) => {
    const formattedNumber = `${chat.phoneNumber}@${chat.id.server}`
    return {
      [Message.TEXT]: async () => {
        const text = await parse.text(
          quickReply.message as string,
          chat.phoneNumber,
        )
        return await wa.send.text(formattedNumber, text)
      },
      [Message.IMAGE]: async () => {
        const file = await db.media
          .where({ parentId: quickReply.id, type: Media.QUICK_REPLY })
          .first()
        if (!file) {
          alert('Image not found')
          return
        }
        const messageData = quickReply.message as { caption?: string }
        return await wa.send.file(formattedNumber, file.file, {
          type: 'image',
          caption: messageData.caption,
        })
      },
      [Message.VIDEO]: async () => {
        const file = await db.media
          .where({ parentId: quickReply.id, type: Media.QUICK_REPLY })
          .first()
        if (!file) {
          alert('Video not found')
          return
        }
        const messageData = quickReply.message as { caption?: string }
        return await wa.send.file(formattedNumber, file.file, {
          type: 'video',
          caption: messageData.caption,
        })
      },
      [Message.FILE]: async () => {
        const file = await db.media
          .where({ parentId: quickReply.id, type: Media.QUICK_REPLY })
          .first()
        if (!file) {
          alert('Document not found')
          return
        }

        const caption = quickReply.message as string
        return await wa.send.file(formattedNumber, file.file, {
          type: 'document',
          caption: caption,
        })
      },
      [Message.LOCATION]: async () => {
        const messageData = quickReply.message as {
          lat: string
          lng: string
          name?: string
          address?: string
          url?: string
        }
        return await wa.send.location(formattedNumber, { ...messageData })
      },
      [Message.POLL]: async () => {
        const { name, choices } = quickReply.message as {
          name: string
          choices: string[]
        }
        return await wa.send.poll(formattedNumber, name, choices)
      },
    }
  }

  const handleSend = async (quickReply: QuickReply) => {
    const activeChat = await wa.chat.getActiveChat()
    if (!activeChat) {
      alert('Please select chat')
      return
    }

    if (actions(quickReply, activeChat)[quickReply.type]) {
      const result = await actions(quickReply, activeChat)[quickReply.type]?.()
      console.log('result', result)
    } else {
      console.error(
        `No action defined for quick reply type: ${quickReply.type}`,
      )
      alert(`Cannot send quick reply: unsupported type "${quickReply.type}".`)
    }
  }

  const handleDelete = async (quickReply: QuickReply) => {
    if (!confirm('Are you sure you want to delete this quick reply?')) return
    if (quickReply.id === undefined) return
    await db.quickReplies.delete(quickReply.id)
    await db.media
      .where({ type: Media.QUICK_REPLY, parentId: quickReply.id })
      .delete()
  }

  const handleEdit = (quickReply: QuickReply) => {
    setEditingQuickReply(quickReply)
    modalCreateUpdate.open()
  }

  const handleOpenCreateModal = () => {
    setEditingQuickReply(null)
    modalCreateUpdate.open()
  }

  const renderQuickReply = (quickReply: QuickReply) => {
    if (quickReply.id === undefined) return null
    return (
      <Card withBorder h={120} key={quickReply.id}>
        <Stack justify="space-between" h={'100%'}>
          <Text fw={500}>{truncate(quickReply.name, 20)}</Text>
          <Group justify="space-between">
            <Group gap={4}>
              {' '}
              <Badge>{quickReply.type}</Badge>
            </Group>
            <Group gap={0}>
              <ActionIcon
                variant="subtle"
                onClick={async () => await handleSend(quickReply)}
                title="Send"
              >
                <Icon fontSize={22} icon={'tabler:send'} />
              </ActionIcon>
              <ActionIcon
                variant="subtle"
                color="blue"
                onClick={() => handleEdit(quickReply)}
                title="Edit"
              >
                <Icon fontSize={22} icon={'tabler:edit'} />
              </ActionIcon>
              <ActionIcon
                variant="subtle"
                color="red"
                onClick={() => handleDelete(quickReply)}
                title="Delete"
              >
                <Icon fontSize={22} icon={'tabler:trash'} />
              </ActionIcon>
            </Group>
          </Group>
        </Stack>
      </Card>
    )
  }

  return (
    <LayoutPage title="Quick Reply" width={400}>
      <Stack p={'sm'}>
        <Group justify="space-between">
          <Box></Box>
          <Button
            size="xs"
            leftSection={<Icon icon="tabler:plus" fontSize={20} />}
            onClick={handleOpenCreateModal}
          >
            Add
          </Button>
        </Group>
        <Stack>{quickReplies?.map(renderQuickReply)}</Stack>
      </Stack>
      <ModalCreateUpdateQuickReply
        opened={showModalCreateUpdate}
        onClose={() => {
          modalCreateUpdate.close()
          setEditingQuickReply(null)
        }}
        data={editingQuickReply}
      />
    </LayoutPage>
  )
}

export default PageQuickReply
