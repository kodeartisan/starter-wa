import LayoutPage from '@/components/Layout/LayoutPage'
import { Message } from '@/constants'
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
import React from 'react'
import ModalCreateUpdateQuickReply from './ ModalCreateUpdateQuickReply'

const PageQuickReply: React.FC = () => {
  const wa = useWa()
  const quickReplies = useLiveQuery(() => db.quickReplies.toArray())
  const [showModalCreateUpdate, modalCreateUpdate] = useDisclosure(false)

  const actions = (quickReply: QuickReply, chat: any) => {
    return {
      [Message.TEXT]: async () => {
        const text = await parse.text(quickReply.message, chat.phoneNumber)
        return await wa.send.text(chat.phoneNumber, text)
      },
    }
  }

  const handleSend = async (quickReply: QuickReply) => {
    const activeChat = await wa.chat.getActiveChat()
    if (!activeChat) {
      alert('Please select chat')
      return
    }
    const result = await actions(quickReply, activeChat)[quickReply.type]?.()
    console.log('result', result)
  }

  const renderQuickReply = (quickReply: QuickReply) => {
    return (
      <Card withBorder h={120} key={quickReply.id}>
        <Stack justify="space-between" h={'100%'}>
          <Text fw={500}>{truncate(quickReply.name, 20)}</Text>
          <Group justify="space-between">
            <Group gap={0}>
              <Badge>{quickReply.type}</Badge>;
            </Group>
            <Group gap={0}>
              <ActionIcon
                variant="subtle"
                onClick={async () => await handleSend(quickReply)}
              >
                <Icon fontSize={22} icon={'tabler:send'} />
              </ActionIcon>
              <ActionIcon variant="subtle" color="red">
                <Icon fontSize={22} icon={'tabler:trash'} />
              </ActionIcon>
            </Group>
          </Group>
        </Stack>
      </Card>
    )
  }

  const handleCreateUpdate = () => {}
  return (
    <LayoutPage title="Quick Reply" width={400}>
      <Stack p={'sm'}>
        <Group justify="space-between">
          <Box></Box>
          <Button
            size="xs"
            leftSection={<Icon icon="tabler:plus" fontSize={20} />}
            onClick={modalCreateUpdate.toggle}
          >
            Add
          </Button>
        </Group>
        <Stack>{quickReplies?.map(renderQuickReply)}</Stack>
      </Stack>
      <ModalCreateUpdateQuickReply
        opened={showModalCreateUpdate}
        onClose={modalCreateUpdate.toggle}
      />
    </LayoutPage>
  )
}

export default PageQuickReply
