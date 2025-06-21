// src/components/Pages/MyContact/Modal/ModalAddLabelToContacts.tsx
import Modal from '@/components/Modal/Modal'
import db from '@/libs/db'
import {
  Button,
  Center,
  Group,
  Select,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useLiveQuery } from 'dexie-react-hooks'
import React, { useMemo, useState } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (labelId: string | null) => void
  totalContacts: number
}

const ModalAddLabelToContacts: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
  totalContacts,
}) => {
  // Fetch all available labels from the database
  const labels = useLiveQuery(() => db.labels.toArray(), [])
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null)

  // Format the labels for the Select component
  const formattedLabels = useMemo(() => {
    return (
      labels
        ?.filter((label) => label.custom) // Only allow adding to custom labels
        .map((label) => ({
          value: label.id.toString(),
          label: `${label.label} (${label.numbers?.length || 0})`,
        })) || []
    )
  }, [labels])

  const handleSubmit = () => {
    if (selectedLabel) {
      onSubmit(selectedLabel)
    }
  }

  const handleClose = () => {
    setSelectedLabel(null) // Reset state on close
    onClose()
  }

  return (
    <Modal opened={opened} onClose={handleClose} w={500} withCloseButton>
      <Stack>
        <Center>
          <Title order={4}>Add Label to Contacts</Title>
        </Center>
        {/* MODIFIED: The text now dynamically displays the number of selected contacts. */}
        {/* This uses the `totalContacts` prop to give the user immediate confirmation. */}
        <Text ta="center" size="sm" c="dimmed">
          Select a label to add to the {totalContacts} selected contacts.
        </Text>
        <Select
          label="Label"
          placeholder="Choose a label"
          data={formattedLabels}
          value={selectedLabel}
          onChange={setSelectedLabel}
          searchable
          clearable
          data-autofocus
        />
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!selectedLabel}>
            Save
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalAddLabelToContacts
