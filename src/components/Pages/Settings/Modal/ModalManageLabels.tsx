// src/components/Pages/Settings/Modal/ModalManageLabels.tsx
import ModalCreateUpdateLabel from '@/components/Label/ModalCreateUpdateLabel'
import Modal from '@/components/Modal/Modal'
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
import { When } from 'react-if' // ++ MODIFIED: Imported When

interface Props {
  opened: boolean
  onClose: () => void
}

const ModalManageLabels: React.FC<Props> = ({ opened, onClose }) => {
  const allLabels = useLiveQuery(
    () => db.labels.where('custom').equals(1).toArray(),
    [],
  )
  const [showModalCreateUpdate, modalCreateUpdateHandlers] =
    useDisclosure(false)
  const [editingLabel, setEditingLabel] = useState<Label | null>(null)
  const license = useLicense()

  const handleCreate = () => {
    if (license.isFree() && allLabels && allLabels.length >= 1) {
      showModalUpgrade()
      return
    }
    setEditingLabel(null)
    modalCreateUpdateHandlers.open()
  }

  const handleEdit = (label: Label) => {
    setEditingLabel(label)
    modalCreateUpdateHandlers.open()
  }

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this label?')) {
      await db.labels.delete(id)
    }
  }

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

  const groupedLabels = useMemo(() => {
    if (!allLabels) return []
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
              rightSection={
                // ++ MODIFIED: Conditionally render the PRO badge.
                <When
                  condition={
                    license.isFree() && allLabels && allLabels.length >= 1
                  }
                >
                  <Badge size="sm" variant="filled" color="teal">
                    PRO
                  </Badge>
                </When>
              }
            >
              Create Label
            </Button>
          </Group>
          {groupedLabels.map(({ group, labels }) => (
            <Box key={group} mt="lg">
              <Title order={5} mb="sm" c="dimmed">
                {group}
              </Title>
              <DataTable
                records={labels}
                columns={columns}
                minHeight={0}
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
