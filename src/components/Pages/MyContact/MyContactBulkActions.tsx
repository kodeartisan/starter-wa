// src/components/Pages/MyContact/MyContactBulkActions.tsx
import { Icon } from '@iconify/react'
import { Box, Button, Flex, Group, Text } from '@mantine/core'
import React from 'react'

interface Props {
  selectedCount: number
  onAddLabel: () => void
  onDelete: () => void
}

/**
 * @component MyContactBulkActions
 * @description Renders a conditional bar for performing bulk actions (e.g., add label, delete) on selected contacts.
 * Extracted from PageMyContact.
 */
const MyContactBulkActions: React.FC<Props> = ({
  selectedCount,
  onAddLabel,
  onDelete,
}) => {
  if (selectedCount === 0) {
    return null
  }

  return (
    <Box
      p="sm"
      style={{
        border: '1px solid var(--mantine-color-gray-3)',
        borderRadius: 'var(--mantine-radius-md)',
      }}
    >
      <Flex justify="space-between" align="center">
        <Text fw={500} size="sm">
          {selectedCount} contacts selected
        </Text>
        <Group>
          <Button
            variant="light"
            color="blue"
            size="xs"
            leftSection={<Icon icon="tabler:tag" fontSize={16} />}
            onClick={onAddLabel}
          >
            Add Label
          </Button>
          <Button
            variant="light"
            color="red"
            size="xs"
            leftSection={<Icon icon="tabler:trash" fontSize={16} />}
            onClick={onDelete}
          >
            Delete Contacts
          </Button>
        </Group>
      </Flex>
    </Box>
  )
}

export default MyContactBulkActions
