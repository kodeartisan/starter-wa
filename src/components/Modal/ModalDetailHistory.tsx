import MessageStatus from '@/components/Datatable/MessageStatus'
import Modal from '@/components/Modal/Modal'
import { Status } from '@/constants'
import type { Broadcast, BroadcastContact } from '@/libs/db'
import db from '@/libs/db'
import { Icon } from '@iconify/react'
import {
  Card,
  Center,
  Divider,
  Grid,
  Group,
  RingProgress,
  ScrollArea,
  SimpleGrid,
  Stack,
  Table,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import dayjs from 'dayjs'
import { useLiveQuery } from 'dexie-react-hooks'
import React, { useMemo } from 'react'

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
    if (!data?.id) return []
    return await db.broadcastContacts.where({ broadcastId: data.id }).toArray()
  }, [data])

  const { stats, ringProgressData, summaryData } = useMemo(() => {
    const defaultStats = {
      total: 0,
      success: 0,
      failed: 0,
      pending: 0,
      running: 0,
      scheduled: 0,
      cancelled: 0,
    }

    if (!contacts || contacts.length === 0) {
      return { stats: defaultStats, ringProgressData: [], summaryData: [] }
    }

    const total = contacts.length
    const success = contacts.filter((c) => c.status === Status.SUCCESS).length
    const failed = contacts.filter((c) => c.status === Status.FAILED).length
    const pending = contacts.filter((c) => c.status === Status.PENDING).length
    const running = contacts.filter((c) => c.status === Status.RUNNING).length
    const scheduled = contacts.filter(
      (c) => c.status === Status.SCHEDULER,
    ).length
    const cancelled = contacts.filter(
      (c) => c.status === Status.CANCELLED,
    ).length

    const calculatedStats = {
      total,
      success,
      failed,
      pending,
      running,
      scheduled,
      cancelled,
    }

    const progressData = [
      {
        value: (success / total) * 100,
        color: 'teal',
        tooltip: `${success} Successful`,
      },
      {
        value: (failed / total) * 100,
        color: 'red',
        tooltip: `${failed} Failed`,
      },
      {
        value: (pending / total) * 100,
        color: 'yellow',
        tooltip: `${pending} Pending`,
      },
      {
        value: (running / total) * 100,
        color: 'orange',
        tooltip: `${running} Running`,
      },
      {
        value: (scheduled / total) * 100,
        color: 'blue',
        tooltip: `${scheduled} Scheduled`,
      },
      {
        value: (cancelled / total) * 100,
        color: 'gray',
        tooltip: `${cancelled} Cancelled`,
      },
    ].filter((section) => section.value > 0)

    const summaryItems = [
      {
        title: 'Success',
        value: success,
        color: 'teal',
        icon: 'tabler:circle-check',
      },
      {
        title: 'Failed',
        value: failed,
        color: 'red',
        icon: 'tabler:circle-x',
      },
      {
        title: 'Pending',
        value: pending,
        color: 'yellow',
        icon: 'tabler:clock',
      },
      {
        title: 'Running',
        value: running,
        color: 'orange',
        icon: 'tabler:player-play',
      },
      {
        title: 'Scheduled',
        value: scheduled,
        color: 'blue',
        icon: 'tabler:calendar-event',
      },
      {
        title: 'Cancelled',
        value: cancelled,
        color: 'gray',
        icon: 'tabler:ban',
      },
    ].filter((item) => item.value > 0)

    return {
      stats: calculatedStats,
      ringProgressData: progressData,
      summaryData: summaryItems,
    }
  }, [contacts])

  const renderSummaryCards = () => {
    return summaryData.map((item) => (
      <Card withBorder radius="md" p="sm" key={item.title}>
        <Group wrap="nowrap">
          <ThemeIcon color={item.color} variant="light" size={40} radius="md">
            <Icon icon={item.icon} fontSize={24} />
          </ThemeIcon>
          <div>
            <Text c="dimmed" size="xs" tt="uppercase" fw={700}>
              {item.title}
            </Text>
            <Text fw={700} size="xl">
              {item.value}
            </Text>
          </div>
        </Group>
      </Card>
    ))
  }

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
    <Modal opened={opened} onClose={onClose} w={850} withCloseButton>
      <Stack p="md">
        <Title order={3} ta="center">
          Report for: {data?.name || 'Broadcast'}
        </Title>

        {contacts && contacts.length > 0 ? (
          <>
            <Card withBorder radius="md" mt="md" shadow="none">
              <Grid align="center">
                <Grid.Col span={{ base: 12, md: 4 }}>
                  <Center>
                    <RingProgress
                      size={170}
                      thickness={16}
                      sections={ringProgressData}
                      label={
                        <Stack align="center" gap={0}>
                          <Text c="dimmed" size="sm">
                            Total
                          </Text>
                          <Title order={2}>{stats.total}</Title>
                          <Text c="dimmed" size="sm">
                            Recipients
                          </Text>
                        </Stack>
                      }
                    />
                  </Center>
                </Grid.Col>
                <Grid.Col span={{ base: 12, md: 8 }}>
                  <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="lg">
                    {renderSummaryCards()}
                  </SimpleGrid>
                </Grid.Col>
              </Grid>
            </Card>

            <Divider my="md" label="Recipient Details" labelPosition="center" />

            <ScrollArea h={300}>
              <Table striped highlightOnHover withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Recipient</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th>Sent At</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>{contacts?.map(renderBody)}</Table.Tbody>
              </Table>
            </ScrollArea>
          </>
        ) : (
          <Center h={200}>
            <Stack align="center">
              <Icon icon="tabler:database-off" fontSize={48} color="gray" />
              <Text c="dimmed">
                No recipient data found for this broadcast.
              </Text>
            </Stack>
          </Center>
        )}
      </Stack>
    </Modal>
  )
}

export default ModalDetailHistory
