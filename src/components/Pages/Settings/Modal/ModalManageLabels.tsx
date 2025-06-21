// src/components/Pages/Settings/Modal/ModalManageLabels.tsx
import ModalCreateUpdateLabel from '@/components/Label/ModalCreateUpdateLabel'
import Modal from '@/components/Modal/Modal'
// ++ ADDED: Import useLicense hook and showModalUpgrade utility.
import useLicense from '@/hooks/useLicense'
import db, { type Label } from '@/libs/db'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Stack,
  Text,
  Title,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React, { useMemo, useState } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
}

const ModalManageLabels: React.FC<Props> = ({ opened, onClose }) => {
  // Fetches only custom labels created by the user
  const allLabels = useLiveQuery(
    () => db.labels.where('custom').equals(1).toArray(),
    [],
  )
  const [showModalCreateUpdate, modalCreateUpdateHandlers] =
    useDisclosure(false)
  const [editingLabel, setEditingLabel] = useState<Label | null>(null)
  // ++ ADDED: Initialize license hook.
  const license = useLicense()

  // Handler to open the create/update modal for creating a new label
  const handleCreate = () => {
    // ++ ADDED: Check if the user is on the free plan and has reached the limit of 1 custom label.
    if (license.isFree() && allLabels && allLabels.length >= 1) {
      showModalUpgrade()
      return
    }
    setEditingLabel(null)
    modalCreateUpdateHandlers.open()
  }

  // Handler to open the create/update modal with existing label data for editing
  const handleEdit = (label: Label) => {
    setEditingLabel(label)
    modalCreateUpdateHandlers.open()
  }

  // Handler to delete a label
  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this label?')) {
      await db.labels.delete(id)
    }
  }

  // Define the columns for the DataTable
  const columns: DataTableColumn<Label>[] = useMemo(
    () => [
      {
        accessor: 'label',
        title: 'Label Name',
        render: (label) => (
          <Badge color={label.color || 'gray'} variant="light" size="lg">
            {label.label}
          </Badge>
        ),
      },
      {
        accessor: 'contacts',
        title: 'Contacts',
        render: (label) => <Text>{label.numbers?.length || 0}</Text>,
      },
      {
        accessor: 'actions',
        title: <Box mr="xs">Actions</Box>,
        textAlign: 'right',
        render: (label) => (
          <Group gap={4} justify="flex-end" wrap="nowrap">
            <Tooltip label="Edit Label">
              <ActionIcon
                variant="subtle"
                color="blue"
                onClick={() => handleEdit(label)}
              >
                <Icon icon="tabler:edit" />
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Delete Label">
              <ActionIcon
                variant="subtle"
                color="red"
                onClick={() => handleDelete(label.id)}
              >
                <Icon icon="tabler:trash" />
              </ActionIcon>
            </Tooltip>
          </Group>
        ),
      },
    ],
    [],
  )

  // Group labels by the 'group' field for organized display
  const groupedLabels = useMemo(() => {
    if (!allLabels) return []
    // Group labels and handle 'undefined' group names
    const grouped = _.groupBy(allLabels, 'group')
    return Object.entries(grouped).map(([group, labels]) => ({
      group: group === 'undefined' ? 'Ungrouped' : group,
      labels,
    }))
  }, [allLabels])

  return (
    <>
      <Modal opened={opened} onClose={onClose} w={850} withCloseButton>
        <Stack>
          <Group justify="end">
            <Button
              leftSection={<Icon icon="tabler:plus" fontSize={18} />}
              onClick={handleCreate}
            >
              {' '}
              Create Label{' '}
            </Button>
          </Group>
          {/* Map through each group and render a separate DataTable for it */}
          {groupedLabels.map(({ group, labels }) => (
            <Box key={group} mt="lg">
              <Title order={5} mb="sm" c="dimmed">
                {group}
              </Title>
              <DataTable
                records={labels}
                columns={columns}
                minHeight={0} // Adjusts height dynamically
                withTableBorder
                borderRadius="sm"
                shadow="xs"
                striped
                highlightOnHover
                noRecordsText="No labels in this group."
              />
            </Box>
          ))}
        </Stack>
      </Modal>
      {/* The modal for creating or updating a label */}
      <ModalCreateUpdateLabel
        opened={showModalCreateUpdate}
        onClose={() => {
          modalCreateUpdateHandlers.close()
          setEditingLabel(null)
        }}
        data={editingLabel}
      />
    </>
  )
}

export default ModalManageLabels
