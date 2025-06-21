// src/components/Pages/MyContact/Modal/ModalCustomField.tsx
import Modal from '@/components/Modal/Modal'
import useDataQuery from '@/hooks/useDataQuery'
// ++ ADDED: Import useLicense hook and showModalUpgrade utility.
import useLicense from '@/hooks/useLicense'
import db, { type CustomField } from '@/libs/db'
import CustomFieldModel from '@/models/CustomFieldModel'
import toast from '@/utils/toast'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Group,
  Menu,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { DataTable } from 'mantine-datatable'
import React from 'react'
import ModalCurrencyCustomField from './ModalCurrencyCustomField'
import ModalDateCustomField from './ModalDateCustomField'
import ModalDateTimeCustomField from './ModalDateTimeCustomField'
import ModalPasswordCustomField from './ModalPasswordCustomField'
import ModalRatingCustomField from './ModalRatingCustomField'
import ModalSelectCustomField from './ModalSelectCustomField'
import ModalTextareaCustomField from './ModalTextareaCustomField'
import ModalTextCustomField from './ModalTextCustomField'
import ModalToggleCustomField from './ModalToggleCustomField'

interface Props {
  opened: boolean
  onClose: () => void
}

const ModalCustomField: React.FC<Props> = ({ opened, onClose }) => {
  const dataQuery = useDataQuery<CustomField>({ table: db.customFields })
  // ++ ADDED: Initialize license hook.
  const license = useLicense()
  const [showModalText, modalText] = useDisclosure(false)
  const [showModalTextarea, modalTextarea] = useDisclosure(false)
  const [showModalDate, modalDate] = useDisclosure(false)
  const [showModalDateTime, modalDateTime] = useDisclosure(false)
  const [showModalSelect, modalSelect] = useDisclosure(false)
  const [showModalToggle, modalToggle] = useDisclosure(false)
  const [showModalRating, modalRating] = useDisclosure(false)
  const [showModalPassword, modalPassword] = useDisclosure(false)
  const [showModalCurrency, modalCurrency] = useDisclosure(false)

  // Handles the deletion of a custom field and all its associated data
  const handleDelete = async (customField: CustomField) => {
    if (
      !confirm(
        'Are you sure you want to delete this custom field and all its associated data?',
      )
    ) {
      return
    }
    try {
      await CustomFieldModel.deleteById(customField.id)
    } catch (error) {
      console.error('Failed to delete custom field:', error)
      toast.error('Failed to delete custom field. Please try again.')
    }
  }

  // ++ ADDED: A handler to check for feature limits before opening a creation modal.
  /**
   * @description Checks the user's license against the feature limit before opening a creation modal.
   * @param openModalCallback The function to call to open the modal if the check passes.
   */
  const handleOpenCreateModal = (openModalCallback: () => void) => {
    // Check if the user is on the free plan and has reached the limit of 1 custom field.
    if (license.isFree() && dataQuery.totalRecords >= 1) {
      // If the limit is reached, show the upgrade modal and stop execution.
      showModalUpgrade()
      return
    }
    // If the check passes, call the original function to open the modal.
    openModalCallback()
  }

  // Renders the icon and capitalized name for a given custom field type
  const renderCustomFieldType = (customField: CustomField) => {
    let iconName = ''
    switch (customField.type) {
      case 'text':
        iconName = 'tabler:text-size'
        break
      case 'textarea':
        iconName = 'tabler:file-text'
        break
      case 'date':
        iconName = 'tabler:calendar'
        break
      case 'datetime':
        iconName = 'tabler:calendar-time'
        break
      case 'select':
        iconName = 'tabler:select'
        break
      case 'toggle':
        iconName = 'tabler:toggle-left'
        break
      case 'password':
        iconName = 'tabler:lock'
        break
      case 'rating':
        iconName = 'tabler:star'
        break
      case 'currency':
        iconName = 'tabler:cash'
        break
      default:
        iconName = 'tabler:question-mark'
    }
    const capitalizedType =
      customField.type.charAt(0).toUpperCase() + customField.type.slice(1)
    return (
      <Group gap="xs" wrap="nowrap">
        <Icon icon={iconName} fontSize={20} />
        <Text>{capitalizedType}</Text>
      </Group>
    )
  }

  return (
    <>
      <Modal opened={opened} onClose={onClose} w={700} withCloseButton>
        <Stack>
          <Group justify="space-between">
            <TextInput
              placeholder={`Search by ${dataQuery.searchField}...`}
              size="sm"
              value={dataQuery.search}
              onChange={(e) => dataQuery.setSearch(e.currentTarget.value)}
            />
            <Menu>
              <Menu.Target>
                <Button
                  size="xs"
                  leftSection={<Icon icon="tabler:plus" fontSize={20} />}
                >
                  {' '}
                  Add{' '}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                {/* ++ MODIFIED: Each onClick now uses the handleOpenCreateModal wrapper. */}
                <Menu.Item
                  onClick={() => handleOpenCreateModal(modalText.toggle)}
                  leftSection={<Icon icon={'tabler:text-size'} fontSize={22} />}
                >
                  <Text fw={500}>Text</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={() => handleOpenCreateModal(modalTextarea.toggle)}
                  leftSection={<Icon icon={'tabler:file-text'} fontSize={22} />}
                >
                  <Text fw={500}>Textarea</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={() => handleOpenCreateModal(modalCurrency.toggle)}
                  leftSection={<Icon icon={'tabler:cash'} fontSize={22} />}
                >
                  <Text fw={500}>Currency</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={() => handleOpenCreateModal(modalDate.toggle)}
                  leftSection={<Icon icon={'tabler:calendar'} fontSize={22} />}
                >
                  <Text fw={500}>Date</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={() => handleOpenCreateModal(modalDateTime.toggle)}
                  leftSection={
                    <Icon icon={'tabler:calendar-time'} fontSize={22} />
                  }
                >
                  <Text fw={500}>Date & Time</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={() => handleOpenCreateModal(modalSelect.toggle)}
                  leftSection={<Icon icon={'tabler:select'} fontSize={22} />}
                >
                  <Text fw={500}>Select</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={() => handleOpenCreateModal(modalRating.toggle)}
                  leftSection={<Icon icon={'tabler:star'} fontSize={22} />}
                >
                  <Text fw={500}>Rating</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={() => handleOpenCreateModal(modalToggle.toggle)}
                  leftSection={
                    <Icon icon={'tabler:toggle-left'} fontSize={22} />
                  }
                >
                  <Text fw={500}>Toggle</Text>
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
          <DataTable
            records={dataQuery?.data}
            totalRecords={dataQuery?.totalRecords}
            recordsPerPage={dataQuery?.pageSize}
            page={dataQuery?.page}
            onPageChange={dataQuery?.setPage}
            columns={[
              { accessor: 'name', width: 400 },
              {
                accessor: 'type',
                title: 'Type',
                render: renderCustomFieldType,
              },
              {
                accessor: 'actions',
                title: '',
                textAlign: 'right',
                render: (customField: CustomField) => (
                  <Group gap={4} justify="right" wrap="nowrap">
                    <ActionIcon
                      color="red"
                      variant="subtle"
                      size={'sm'}
                      onClick={async () => await handleDelete(customField)}
                    >
                      <Icon icon="tabler:trash" fontSize={22} />
                    </ActionIcon>
                  </Group>
                ),
              },
            ]}
          />
        </Stack>
      </Modal>
      {/* Modals for creating different field types */}
      <ModalTextCustomField
        opened={showModalText}
        onClose={modalText.close}
        onSubmit={modalText.close}
      />
      <ModalTextareaCustomField
        opened={showModalTextarea}
        onClose={modalTextarea.close}
        onSubmit={modalTextarea.close}
      />
      <ModalPasswordCustomField
        opened={showModalPassword}
        onClose={modalPassword.close}
        onSubmit={modalPassword.close}
      />
      <ModalCurrencyCustomField
        opened={showModalCurrency}
        onClose={modalCurrency.close}
        onSubmit={modalCurrency.close}
      />
      <ModalDateCustomField
        opened={showModalDate}
        onClose={modalDate.close}
        onSubmit={modalDate.close}
      />
      <ModalDateTimeCustomField
        opened={showModalDateTime}
        onClose={modalDateTime.close}
        onSubmit={modalDateTime.close}
      />
      <ModalSelectCustomField
        opened={showModalSelect}
        onClose={modalSelect.close}
        onSubmit={modalSelect.close}
      />
      <ModalRatingCustomField
        opened={showModalRating}
        onClose={modalRating.close}
        onSubmit={modalRating.close}
      />
      <ModalToggleCustomField
        opened={showModalToggle}
        onClose={modalToggle.close}
        onSubmit={modalToggle.close}
      />
    </>
  )
}

export default ModalCustomField
