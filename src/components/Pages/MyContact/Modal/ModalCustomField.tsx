// src/components/Pages/MyContact/Modal/ModalCustomField.tsx
import Modal from '@/components/Modal/Modal'
import useDataQuery from '@/hooks/useDataQuery'
import db, { type CustomField } from '@/libs/db'
import CustomFieldModel from '@/models/CustomFieldModel'
import toast from '@/utils/toast'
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
import ModalCurrencyCustomField from './ModalCurrencyCustomField' // <-- IMPORT NEW MODAL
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
  const [showModalText, modalText] = useDisclosure(false)
  const [showModalTextarea, modalTextarea] = useDisclosure(false)
  const [showModalDate, modalDate] = useDisclosure(false)
  const [showModalDateTime, modalDateTime] = useDisclosure(false)
  const [showModalSelect, modalSelect] = useDisclosure(false)
  const [showModalToggle, modalToggle] = useDisclosure(false)
  const [showModalRating, modalRating] = useDisclosure(false)
  const [showModalPassword, modalPassword] = useDisclosure(false)
  const [showModalCurrency, modalCurrency] = useDisclosure(false) // <-- ADD STATE FOR NEW MODAL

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
      // -- MODIFIED: Replaced alert with a toast notification.
      toast.error('Failed to delete custom field. Please try again.')
    }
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
      case 'currency': // <-- ADD CASE FOR CURRENCY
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
                <Menu.Item
                  onClick={modalText.toggle}
                  leftSection={<Icon icon={'tabler:text-size'} fontSize={22} />}
                >
                  <Text fw={500}>Text</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={modalTextarea.toggle}
                  leftSection={<Icon icon={'tabler:file-text'} fontSize={22} />}
                >
                  <Text fw={500}>Textarea</Text>
                </Menu.Item>
                {/* ADD NEW MENU ITEM FOR CURRENCY */}
                <Menu.Item
                  onClick={modalCurrency.toggle}
                  leftSection={<Icon icon={'tabler:cash'} fontSize={22} />}
                >
                  <Text fw={500}>Currency</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={modalDate.toggle}
                  leftSection={<Icon icon={'tabler:calendar'} fontSize={22} />}
                >
                  <Text fw={500}>Date</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={modalDateTime.toggle}
                  leftSection={
                    <Icon icon={'tabler:calendar-time'} fontSize={22} />
                  }
                >
                  <Text fw={500}>Date & Time</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={modalSelect.toggle}
                  leftSection={<Icon icon={'tabler:select'} fontSize={22} />}
                >
                  <Text fw={500}>Select</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={modalRating.toggle}
                  leftSection={<Icon icon={'tabler:star'} fontSize={22} />}
                >
                  <Text fw={500}>Rating</Text>
                </Menu.Item>
                <Menu.Item
                  onClick={modalToggle.toggle}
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

      {/* ADD THE NEW MODAL COMPONENT TO THE RENDERED OUTPUT */}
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
