// src/components/Pages/QuickReply/PageQuickReply.tsx
import MessageType from '@/components/Datatable/MessageType'
import LayoutPage from '@/components/Layout/LayoutPage'
import { Media, Message } from '@/constants'
import useWa from '@/hooks/useWa'
import type { QuickReply } from '@/libs/db'
import db from '@/libs/db'
import ContactActivityModel from '@/models/ContactActivityModel'
import parse from '@/utils/parse'
// ++ ADDED: Import the new toast utility.
import toast from '@/utils/toast'
import { truncate } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Card,
  Center,
  Group,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import React, { useMemo, useState } from 'react'
import { When } from 'react-if'
import ModalCreateUpdateQuickReply from './ ModalCreateUpdateQuickReply'

const PageQuickReply: React.FC = () => {
  const wa = useWa()
  const quickReplies = useLiveQuery(() => db.quickReplies.toArray(), [])
  const [showModalCreateUpdate, modalCreateUpdate] = useDisclosure(false)
  // MODIFIED: Allow state to hold a partial quick reply object for cloning
  const [editingQuickReply, setEditingQuickReply] =
    useState<Partial<QuickReply> | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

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
        // ++ MODIFIED: Replaced alert with a toast notification.
        if (!file) {
          toast.error('Image not found for this quick reply.')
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
        // ++ MODIFIED: Replaced alert with a toast notification.
        if (!file) {
          toast.error('Video not found for this quick reply.')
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
        // ++ MODIFIED: Replaced alert with a toast notification.
        if (!file) {
          toast.error('Document not found for this quick reply.')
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
    try {
      const activeChat = await wa.chat.getActiveChat()
      if (!activeChat) {
        // ++ MODIFIED: Replaced alert with a toast notification.
        toast.error('Please select a chat first.')
        return
      }
      const action = actions(quickReply, activeChat)[quickReply.type]
      if (action) {
        await action()
        const contactRecord = await db.contacts
          .where({ number: activeChat.number })
          .first()
        if (contactRecord?.id) {
          await ContactActivityModel.add(
            contactRecord.id,
            'Quick Reply',
            `Used quick reply: "${quickReply.name}"`,
          )
        }
      } else {
        // ++ MODIFIED: Replaced alert with a toast notification.
        toast.error(
          `Cannot send quick reply: unsupported type "${quickReply.type}".`,
        )
      }
    } catch (error) {
      console.error('Failed to send quick reply:', error)
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.error('An error occurred while sending the quick reply.')
    }
  }

  const handleDelete = async (quickReply: QuickReply) => {
    if (!confirm('Are you sure you want to delete this quick reply?')) return
    if (quickReply.id === undefined) return
    // First, delete any associated media to prevent orphaned data.
    await db.media
      .where({ type: Media.QUICK_REPLY, parentId: quickReply.id })
      .delete()
    // After associated media is deleted, delete the quick reply itself.
    await db.quickReplies.delete(quickReply.id)
  }

  const handleEdit = (quickReply: QuickReply) => {
    setEditingQuickReply(quickReply)
    modalCreateUpdate.open()
  }

  // ADDED: Handler for cloning a quick reply.
  const handleClone = (quickReply: QuickReply) => {
    // Create a new quick reply object for cloning, omitting the id
    // and appending "(Copy)" to the name. This ensures it's treated as a new entry.
    const { id, ...restOfQuickReply } = quickReply
    const clonedQuickReply = {
      ...restOfQuickReply,
      name: `${quickReply.name} (Copy)`,
    }
    setEditingQuickReply(clonedQuickReply)
    modalCreateUpdate.open()
  }

  const handleOpenCreateModal = () => {
    setEditingQuickReply(null)
    modalCreateUpdate.open()
  }

  const handleTogglePin = async (quickReply: QuickReply) => {
    if (quickReply.id === undefined) return
    const newPinnedValue = quickReply.pinned ? 0 : Date.now()
    await db.quickReplies.update(quickReply.id, { pinned: newPinnedValue })
  }

  const filteredReplies = useMemo(() => {
    if (!quickReplies) return []
    const sortedReplies = [...quickReplies].sort((a, b) => {
      const pinA = a.pinned || 0
      const pinB = b.pinned || 0
      if (pinA !== pinB) {
        return pinB - pinA
      }
      return a.name.localeCompare(b.name)
    })
    if (!searchQuery) {
      return sortedReplies
    }
    return sortedReplies.filter((reply) =>
      reply.name.toLowerCase().includes(searchQuery.toLowerCase()),
    )
  }, [quickReplies, searchQuery])

  const renderMessagePreview = (reply: QuickReply) => {
    const { type, message } = reply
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
    return (
      <Text c="dimmed" size="sm" mt={4}>
        {truncate(content, 100)}
      </Text>
    )
  }

  const renderQuickReply = (quickReply: QuickReply) => {
    if (quickReply.id === undefined) return null
    return (
      <Card withBorder radius="md" shadow="none" key={quickReply.id}>
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Stack gap="xs" style={{ flex: 1 }}>
            <Group gap="xs" align="center">
              <When condition={quickReply.pinned}>
                <Icon
                  icon="tabler:pin-filled"
                  fontSize={16}
                  color="gray"
                  style={{ transform: 'rotate(45deg)' }}
                />
              </When>
              <Text fw={500}>{quickReply.name}</Text>
            </Group>
            <MessageType type={quickReply.type} />
            {renderMessagePreview(quickReply)}
          </Stack>
          <Stack justify="space-between" align="flex-end" h="100%">
            <Group gap={0} wrap="nowrap">
              <Tooltip label={quickReply.pinned ? 'Unpin' : 'Pin'}>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  onClick={() => handleTogglePin(quickReply)}
                >
                  <Icon
                    icon={
                      quickReply.pinned ? 'tabler:pin-filled' : 'tabler:pin'
                    }
                    fontSize={20}
                  />
                </ActionIcon>
              </Tooltip>
              <Tooltip label="Edit">
                <ActionIcon
                  variant="subtle"
                  color="blue"
                  onClick={() => handleEdit(quickReply)}
                >
                  <Icon icon={'tabler:edit'} fontSize={20} />
                </ActionIcon>
              </Tooltip>
              {/* ADDED: Clone button and its tooltip */}
              <Tooltip label="Clone">
                <ActionIcon
                  variant="subtle"
                  color="teal"
                  onClick={() => handleClone(quickReply)}
                >
                  <Icon icon={'tabler:copy'} fontSize={20} />
                </ActionIcon>
              </Tooltip>
              <Tooltip label="Delete">
                <ActionIcon
                  variant="subtle"
                  color="red"
                  onClick={() => handleDelete(quickReply)}
                >
                  <Icon icon={'tabler:trash'} fontSize={20} />
                </ActionIcon>
              </Tooltip>
            </Group>
            <Button
              size="compact-md"
              leftSection={<Icon icon={'tabler:send'} fontSize={18} />}
              onClick={async () => await handleSend(quickReply)}
            >
              {' '}
              Send{' '}
            </Button>
          </Stack>
        </Group>
      </Card>
    )
  }

  return (
    <LayoutPage title="Quick Reply" width={450}>
      <Stack>
        <Group justify="space-between">
          <TextInput
            size="sm"
            placeholder="Search quick replies..."
            leftSection={<Icon icon="tabler:search" fontSize={16} />}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.currentTarget.value)}
          />
          <Button
            leftSection={<Icon icon="tabler:plus" fontSize={20} />}
            onClick={handleOpenCreateModal}
          >
            {' '}
            Create{' '}
          </Button>
        </Group>
        <When condition={filteredReplies.length > 0}>
          <Stack gap="md">{filteredReplies.map(renderQuickReply)}</Stack>
        </When>
        <When condition={filteredReplies.length === 0}>
          <Center mt="xl">
            <Stack align="center" gap="sm">
              <Icon icon="tabler:message-off" fontSize={50} color="gray" />
              <Text c="dimmed">
                {' '}
                {searchQuery
                  ? 'No quick replies found.'
                  : "You don't have any quick replies yet."}{' '}
              </Text>
              {!searchQuery && (
                <Button variant="outline" onClick={handleOpenCreateModal}>
                  {' '}
                  Create Your First Quick Reply{' '}
                </Button>
              )}
            </Stack>
          </Center>
        </When>
      </Stack>
      <ModalCreateUpdateQuickReply
        opened={showModalCreateUpdate}
        onClose={() => {
          modalCreateUpdate.close()
          setEditingQuickReply(null)
        }}
        //@ts-ignore
        data={editingQuickReply}
      />
    </LayoutPage>
  )
}

export default PageQuickReply
