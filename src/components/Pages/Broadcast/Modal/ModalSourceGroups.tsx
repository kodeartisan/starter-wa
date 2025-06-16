// src/components/Pages/Broadcast/Modal/ModalSourceGroups.tsx
import Modal from '@/components/Modal/Modal'
import { useAppStore } from '@/stores/app'
import {
  Button,
  Card,
  Center,
  Checkbox,
  Group,
  Loader,
  ScrollArea,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import React, { useMemo, useState } from 'react'
import { When } from 'react-if'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (recipients: any[]) => void
}

/**
 * @component ModalSourceGroups
 * @description A modal component to select recipients from the user's WhatsApp groups.
 */
const ModalSourceGroups: React.FC<Props> = ({ opened, onClose, onSubmit }) => {
  const { groups } = useAppStore()
  const [selectedGroups, setSelectedGroups] = useState<string[]>([])

  // Memoize the formatted group data to prevent re-computation on every render
  const formattedGroups = useMemo(() => {
    return (
      groups?.map((group: any) => ({
        label: `${group.name} (${group.participants.length} members)`,
        value: group.id,
      })) || []
    )
  }, [groups])

  // Handles toggling the selection of a single group
  const handleToggleGroup = (groupId: string) => {
    setSelectedGroups((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId],
    )
  }

  // Handles form submission by preparing recipient data from selected groups
  const handleSubmit = () => {
    // Filter the original groups array to get the full objects for the selected IDs
    const finalRecipients =
      groups
        ?.filter((group: any) => selectedGroups.includes(group.id))
        .map((group: any) => ({
          number: group.id, // The group's ID (e.g., xxxxx@g.us)
          name: group.name, // The group's name
          source: 'Group', // The source identifier
        })) || []

    onSubmit(finalRecipients)
    handleClose()
  }

  // Resets the local state and calls the parent's close handler
  const handleClose = () => {
    setSelectedGroups([])
    onClose()
  }

  return (
    <>
      <Modal opened={opened} onClose={handleClose} withCloseButton w={500}>
        <Stack>
          <Center>
            <Title order={4}>Add Recipients from Groups</Title>
          </Center>
          <Text size="sm" c="dimmed" ta="center">
            Select the groups you want to broadcast to.
          </Text>

          <When condition={groups.length === 0}>
            <Center h={200}>
              <Loader />
              <Text ml="md">Loading groups...</Text>
            </Center>
          </When>

          <When condition={groups.length > 0}>
            <ScrollArea h={300}>
              <Stack>
                {formattedGroups.map((group) => (
                  <Card
                    key={group.value}
                    withBorder
                    p="xs"
                    radius="sm"
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleToggleGroup(group.value)}
                  >
                    <Group>
                      <Checkbox
                        checked={selectedGroups.includes(group.value)}
                        readOnly
                        aria-label={`Select group ${group.label}`}
                      />
                      <Text>{group.label}</Text>
                    </Group>
                  </Card>
                ))}
              </Stack>
            </ScrollArea>
          </When>

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={selectedGroups.length === 0}
            >
              Add {selectedGroups.length} Group(s)
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}

export default ModalSourceGroups
