import MessageType from '@/components/Datatable/MessageType'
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
  Box,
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
  const quickReplies = useLiveQuery(
    () => db.quickReplies.toArray(),
    [], // Fetch all, sort later
  )
  const [showModalCreateUpdate, modalCreateUpdate] = useDisclosure(false)
  const [editingQuickReply, setEditingQuickReply] = useState<QuickReply | null>(
    null,
  )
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
    try {
      const activeChat = await wa.chat.getActiveChat()
      if (!activeChat) {
        alert('Please select a chat first.')
        return
      }
      const action = actions(quickReply, activeChat)[quickReply.type]
      if (action) {
        await action()
      } else {
        console.error(
          `No action defined for quick reply type: ${quickReply.type}`,
        )
        alert(`Cannot send quick reply: unsupported type "${quickReply.type}".`)
      }
    } catch (error) {
      console.error('Failed to send quick reply:', error)
      alert('An error occurred while sending the quick reply.')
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

  const handleTogglePin = async (quickReply: QuickReply) => {
    if (quickReply.id === undefined) return
    // Use timestamp for pinning to ensure the latest pinned item is on top
    const newPinnedValue = quickReply.pinned ? 0 : Date.now()
    await db.quickReplies.update(quickReply.id, { pinned: newPinnedValue })
  }

  const filteredReplies = useMemo(() => {
    if (!quickReplies) return []

    const sortedReplies = [...quickReplies].sort((a, b) => {
      const pinA = a.pinned || 0
      const pinB = b.pinned || 0
      if (pinA !== pinB) {
        return pinB - pinA // Sort by pinned status descending
      }
      return a.name.localeCompare(b.name) // Then by name ascending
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
      // The Card component now renders inside a Stack, creating a vertical list
      <Card withBorder radius="md" shadow="sm" key={quickReply.id}>
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          {/* Main content on the left */}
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
          {/* Action buttons on the right */}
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
              Send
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
            placeholder="Search quick replies..."
            leftSection={<Icon icon="tabler:search" fontSize={16} />}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.currentTarget.value)}
          />
          <Button
            leftSection={<Icon icon="tabler:plus" fontSize={20} />}
            onClick={handleOpenCreateModal}
          >
            Create
          </Button>
        </Group>
        <When condition={filteredReplies.length > 0}>
          {/* CHANGED: Using Stack for a vertical list layout */}
          <Stack gap="md">{filteredReplies.map(renderQuickReply)}</Stack>
        </When>
        <When condition={filteredReplies.length === 0}>
          <Center mt="xl">
            <Stack align="center" gap="sm">
              <Icon icon="tabler:message-off" fontSize={50} color="gray" />
              <Text c="dimmed">
                {searchQuery
                  ? 'No quick replies found.'
                  : "You don't have any quick replies yet."}
              </Text>
              {!searchQuery && (
                <Button variant="outline" onClick={handleOpenCreateModal}>
                  Create Your First Quick Reply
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
        data={editingQuickReply}
      />
    </LayoutPage>
  )
}

export default PageQuickReply
