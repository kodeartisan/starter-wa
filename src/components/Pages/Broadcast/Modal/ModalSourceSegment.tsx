// src/components/Pages/Broadcast/Modal/ModalSourceSegment.tsx
import Modal from '@/components/Modal/Modal'
import type { Segment } from '@/libs/db'
import SegmentModel from '@/models/SegmentModel' // [MODIFIED] No change needed here, just ensure it's imported
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Center,
  Grid,
  Group,
  Loader,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import React, { useMemo, useState } from 'react'
import ModalCreateUpdateSegment from './ModalCreateUpdateSegment'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (recipients: any[]) => void
}

const ModalSourceSegment: React.FC<Props> = ({ opened, onClose, onSubmit }) => {
  // Live query to always have the latest list of segments
  const segments = useLiveQuery(() => SegmentModel.getAll(), [])

  const [editingSegment, setEditingSegment] = useState<Segment | null>(null)
  const [showCreateUpdateModal, createUpdateModalHandlers] =
    useDisclosure(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Filter segments based on the search query
  const filteredSegments = useMemo(() => {
    if (!segments) return []
    if (!searchQuery) return segments
    return segments.filter((segment) =>
      segment.name.toLowerCase().includes(searchQuery.toLowerCase()),
    )
  }, [segments, searchQuery])

  // Handler to open the create modal
  const handleCreate = () => {
    setEditingSegment(null)
    createUpdateModalHandlers.open()
  }

  // Handler to open the edit modal with the selected segment's data
  const handleEdit = (segment: Segment) => {
    setEditingSegment(segment)
    createUpdateModalHandlers.open()
  }

  // Handler to delete a segment
  const handleDelete = async (segmentId: number) => {
    if (
      confirm(
        'Are you sure you want to delete this segment? This action cannot be undone.',
      )
    ) {
      await SegmentModel.remove(segmentId)
    }
  }

  // [NEW] Handler to clone a segment
  const handleClone = async (segmentId: number) => {
    try {
      await SegmentModel.clone(segmentId)
      // No need to manually refresh state, useLiveQuery handles it automatically.
    } catch (error) {
      console.error('Failed to clone segment:', error)
      alert('An error occurred while cloning the segment.')
    }
  }

  // Handler to evaluate the selected segment and add the results to the recipients list
  const handleSelectSegment = async (segment: Segment) => {
    setIsProcessing(true)
    try {
      const contacts = await SegmentModel.evaluateSegment(segment)
      const recipients = contacts.map((c) => ({
        number: c.number,
        name: c.name || c.number,
        source: `Segment: ${segment.name}`,
      }))
      onSubmit(recipients)
      onClose() // Close the modal upon successful application
    } catch (error) {
      console.error('Failed to evaluate segment:', error)
      alert('An error occurred while processing the segment.')
    } finally {
      setIsProcessing(false)
    }
  }

  // Closes the create/update modal
  const closeModalAndRefresh = () => {
    createUpdateModalHandlers.close()
  }

  return (
    <>
      <Modal opened={opened} onClose={onClose} w={700} withCloseButton>
        <Stack p={'sm'}>
          <Group justify="space-between">
            <TextInput
              placeholder="Search segments..."
              leftSection={<Icon icon="tabler:search" width={16} height={16} />}
              value={searchQuery}
              size="sm"
              onChange={(event) => setSearchQuery(event.currentTarget.value)}
            />
            <Button
              leftSection={<Icon icon="tabler:plus" />}
              onClick={handleCreate}
              size="xs"
            >
              {' '}
              Create Segment{' '}
            </Button>
          </Group>

          <ScrollArea h={450} mt="md">
            <Stack>
              {segments === undefined && (
                <Center p="xl">
                  <Loader />
                </Center>
              )}
              {filteredSegments && filteredSegments.length === 0 && (
                <Center h={150}>
                  <Stack align="center" gap="sm">
                    <Icon icon="tabler:users-off" fontSize={48} color="gray" />
                    <Text c="dimmed">
                      {' '}
                      {searchQuery
                        ? 'No segments match your search.'
                        : 'No segments created yet.'}
                    </Text>
                  </Stack>
                </Center>
              )}
              {filteredSegments?.map((segment) => (
                <Card
                  withBorder
                  shadow="none"
                  key={segment.id}
                  p="md"
                  radius="md"
                >
                  <Grid align="center">
                    <Grid.Col span="auto">
                      <Stack gap={2}>
                        <Group>
                          <Text fw={500}>{segment.name}</Text>
                          <Badge variant="light" color="gray">
                            {`${segment.rules.length} rule(s)`}
                          </Badge>
                        </Group>
                        <Text size="sm" c="dimmed">
                          {segment.description || 'No description provided.'}
                        </Text>
                      </Stack>
                    </Grid.Col>
                    <Grid.Col span="content">
                      <Group gap="xs">
                        <Tooltip label="Edit Segment">
                          <ActionIcon
                            variant="subtle"
                            onClick={() => handleEdit(segment)}
                          >
                            <Icon icon="tabler:edit" />
                          </ActionIcon>
                        </Tooltip>

                        {/* [NEW] Clone button added here */}
                        <Tooltip label="Clone Segment">
                          <ActionIcon
                            variant="subtle"
                            color="blue"
                            onClick={() => handleClone(segment.id)}
                          >
                            <Icon icon="tabler:copy" />
                          </ActionIcon>
                        </Tooltip>

                        <Tooltip label="Delete Segment">
                          <ActionIcon
                            color="red"
                            variant="subtle"
                            onClick={() => handleDelete(segment.id)}
                          >
                            <Icon icon="tabler:trash" />
                          </ActionIcon>
                        </Tooltip>
                        <Button
                          variant="filled"
                          onClick={() => handleSelectSegment(segment)}
                          loading={isProcessing}
                          size="xs"
                        >
                          {' '}
                          Apply{' '}
                        </Button>
                      </Group>
                    </Grid.Col>
                  </Grid>
                </Card>
              ))}
            </Stack>
          </ScrollArea>
        </Stack>
      </Modal>

      <ModalCreateUpdateSegment
        opened={showCreateUpdateModal}
        onClose={createUpdateModalHandlers.close}
        onSubmit={closeModalAndRefresh}
        data={editingSegment}
      />
    </>
  )
}

export default ModalSourceSegment
