// src/components/Pages/Broadcast/Modal/ModalManageSources.tsx
import Modal from '@/components/Modal/Modal'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Group,
  Menu,
  ScrollArea,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import _ from 'lodash'
import { DataTable, type DataTableColumn } from 'mantine-datatable'
import React, { useEffect, useState } from 'react'
import ModalEditRecipient from './ModalEditRecipient'
// ++ ADDED: Import the new modals for saving and loading lists.
import ModalLoadRecipientList from './ModalLoadRecipientList'
import ModalSaveRecipientList from './ModalSaveRecipientList'
import ModalSourceExcel from './ModalSourceExcel'
// ++ ADDED: Import the new ModalSourceGroups component.
import ModalSourceGroups from './ModalSourceGroups'
import ModalSourceLabels from './ModalSourceLabels'
import ModalSourceManual from './ModalSourceManual'
import ModalSourceSegment from './ModalSourceSegment'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (recipients: any[]) => void
  initialRecipients: any[]
}

const ModalManageSources: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
  initialRecipients,
}) => {
  const [recipients, setRecipients] = useState<any[]>([])
  const [editingRecipient, setEditingRecipient] = useState<any | null>(null)

  const [showManualModal, manualModalHandlers] = useDisclosure(false)
  const [showLabelsModal, labelsModalHandlers] = useDisclosure(false)
  const [showExcelModal, excelModalHandlers] = useDisclosure(false)
  const [showMyContactModal, myContactModalHandlers] = useDisclosure(false)
  const [showEditModal, editModalHandlers] = useDisclosure(false)
  const [showSegmentModal, segmentModalHandlers] = useDisclosure(false)
  // ++ ADDED: State management for the new groups modal.
  const [showGroupsModal, groupsModalHandlers] = useDisclosure(false)
  // ++ ADDED: State management for the new save and load modals.
  const [showSaveListModal, saveListModalHandlers] = useDisclosure(false)
  const [showLoadListModal, loadListModalHandlers] = useDisclosure(false)

  // Sync with initial recipients when modal opens
  useEffect(() => {
    if (opened) {
      setRecipients(_.cloneDeep(initialRecipients))
    }
  }, [opened, initialRecipients])

  // Add new recipients and ensure uniqueness
  const handleAddRecipients = (newRecipients: any[]) => {
    const formattedNewRecipients = newRecipients.map((rec) => {
      if (typeof rec === 'string') {
        return { number: rec, name: 'N/A', source: 'Manual' }
      }
      return {
        number: rec.number || rec.phoneNumber,
        name: rec.name || rec.savedName || rec.publicName || 'N/A',
        source: rec.source || 'Import',
      }
    })
    const combined = [...recipients, ...formattedNewRecipients]
    const uniqueRecipients = _.uniqBy(combined, 'number')
    setRecipients(uniqueRecipients)
  }

  const handleDeleteRecipient = (numberToDelete: string) => {
    setRecipients((current) =>
      current.filter((r) => r.number !== numberToDelete),
    )
  }

  const handleOpenEditModal = (recipient: any) => {
    setEditingRecipient(recipient)
    editModalHandlers.open()
  }

  const handleUpdateRecipient = (updatedData: {
    number: string
    name: string
  }) => {
    setRecipients((currentRecipients) =>
      currentRecipients.map((r) =>
        r.number === updatedData.number ? { ...r, name: updatedData.name } : r,
      ),
    )
    editModalHandlers.close()
  }

  const handleClearAll = () => {
    setRecipients([])
  }

  const handleConfirm = () => {
    onSubmit(recipients)
    onClose()
  }

  const columns: DataTableColumn<any>[] = [
    { accessor: 'name', title: 'Name', ellipsis: true },
    { accessor: 'number', title: 'Number', ellipsis: true },
    {
      accessor: 'actions',
      title: <Text>Actions</Text>,
      textAlign: 'right',
      width: '0%',
      render: (recipient) => (
        <Group gap={4} justify="right" wrap="nowrap">
          <Tooltip label="Edit">
            <ActionIcon
              size="sm"
              variant="subtle"
              color="blue"
              onClick={() => handleOpenEditModal(recipient)}
            >
              <Icon icon="tabler:edit" />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Delete">
            <ActionIcon
              size="sm"
              variant="subtle"
              color="red"
              onClick={() => handleDeleteRecipient(recipient.number)}
            >
              <Icon icon="tabler:trash" />
            </ActionIcon>
          </Tooltip>
        </Group>
      ),
    },
  ]

  return (
    <>
      <Modal opened={opened} onClose={onClose} w={900} withCloseButton>
        <Stack justify="space-between" h={'calc(80vh)'} p="sm">
          <Stack>
            <Group justify="space-between">
              <Text fw={500}>Current Recipients ({recipients.length})</Text>
              <Group>
                {/* ++ START: MODIFIED - Add "Save List" button */}
                <Button
                  size="xs"
                  color="blue"
                  variant="outline"
                  onClick={saveListModalHandlers.open}
                  disabled={recipients.length === 0}
                  leftSection={
                    <Icon icon="tabler:device-floppy" fontSize={16} />
                  }
                >
                  Save List
                </Button>
                {/* ++ END: MODIFIED */}
                <Button
                  size="xs"
                  color="red"
                  variant="outline"
                  onClick={handleClearAll}
                  disabled={recipients.length === 0}
                  leftSection={<Icon icon="tabler:x" fontSize={16} />}
                >
                  Clear All
                </Button>
                <Menu shadow="md">
                  <Menu.Target>
                    <Button
                      size="xs"
                      leftSection={<Icon icon="tabler:plus" fontSize={16} />}
                    >
                      Add Recipients
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    {/* ++ START: MODIFIED - Add "Load from Saved List" menu item */}
                    <Menu.Label>Saved Lists</Menu.Label>
                    <Menu.Item
                      leftSection={
                        <Icon icon="tabler:list-check" fontSize={16} />
                      }
                      onClick={loadListModalHandlers.open}
                    >
                      Load from Saved List
                    </Menu.Item>
                    <Menu.Divider />
                    {/* ++ END: MODIFIED */}
                    <Menu.Label>Sources</Menu.Label>
                    <Menu.Item
                      leftSection={
                        <Icon icon="tabler:keyboard" fontSize={16} />
                      }
                      onClick={manualModalHandlers.open}
                    >
                      Manual Input
                    </Menu.Item>
                    <Menu.Item
                      leftSection={
                        <Icon icon="tabler:file-type-xls" fontSize={16} />
                      }
                      onClick={excelModalHandlers.open}
                    >
                      From Excel
                    </Menu.Item>
                    {/* ++ ADDED: Menu item to open the groups modal. */}
                    <Menu.Item
                      leftSection={<Icon icon="tabler:users" fontSize={16} />}
                      onClick={groupsModalHandlers.open}
                    >
                      From Groups
                    </Menu.Item>
                    <Menu.Item
                      leftSection={<Icon icon="tabler:tags" fontSize={16} />}
                      onClick={labelsModalHandlers.open}
                    >
                      From Labels
                    </Menu.Item>
                    <Menu.Item
                      leftSection={
                        <Icon icon="tabler:address-book" fontSize={16} />
                      }
                      onClick={myContactModalHandlers.open}
                    >
                      From My Contacts
                    </Menu.Item>
                    <Menu.Divider />
                    <Menu.Label>Advanced</Menu.Label>
                    <Menu.Item
                      leftSection={
                        <Icon
                          icon="tabler:adjustments-horizontal"
                          fontSize={16}
                        />
                      }
                      onClick={segmentModalHandlers.open}
                    >
                      From Dynamic Segment
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Group>
            </Group>
            <ScrollArea
              h={'calc(70vh - 120px)'}
              style={{
                border: '1px solid #dee2e6',
                borderRadius: '4px',
              }}
            >
              <DataTable
                records={recipients}
                columns={columns}
                minHeight={recipients.length === 0 ? 150 : 0}
                noRecordsText="No recipients added yet."
                withTableBorder={false}
                striped
              />
            </ScrollArea>
          </Stack>
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleConfirm}>Confirm & Close</Button>
          </Group>
        </Stack>
      </Modal>

      <ModalEditRecipient
        opened={showEditModal}
        onClose={editModalHandlers.close}
        onSubmit={handleUpdateRecipient}
        recipientData={editingRecipient}
      />
      <ModalSourceManual
        opened={showManualModal}
        onClose={manualModalHandlers.close}
        onSubmit={handleAddRecipients}
      />
      <ModalSourceExcel
        opened={showExcelModal}
        onClose={excelModalHandlers.close}
        onSubmit={handleAddRecipients}
      />
      <ModalSourceLabels
        opened={showLabelsModal}
        onClose={labelsModalHandlers.close}
        onSubmit={handleAddRecipients}
      />
      {/* ++ ADDED: Render the new ModalSourceGroups component. */}
      <ModalSourceGroups
        opened={showGroupsModal}
        onClose={groupsModalHandlers.close}
        onSubmit={handleAddRecipients}
      />
      <ModalSourceSegment
        opened={showSegmentModal}
        onClose={segmentModalHandlers.close}
        onSubmit={handleAddRecipients}
      />
      {/* ++ ADDED: Render the new modals for saving and loading lists. */}
      <ModalSaveRecipientList
        opened={showSaveListModal}
        onClose={saveListModalHandlers.close}
        recipients={recipients}
      />
      <ModalLoadRecipientList
        opened={showLoadListModal}
        onClose={loadListModalHandlers.close}
        onLoad={handleAddRecipients} // Use the existing handler to merge the loaded list
      />
    </>
  )
}

export default ModalManageSources
