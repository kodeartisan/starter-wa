import ModalCreateUpdateLabel from '@/components/Label/ModalCreateUpdateLabel'
import ModalCustomField from '@/components/Pages/MyContact/Modal/ModalCustomField'
import useWa from '@/hooks/useWa'
import db, { type Contact } from '@/libs/db'
import ContactActivityModel from '@/models/ContactActivityModel'
import CustomFieldModel from '@/models/CustomFieldModel'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Group,
  MultiSelect,
  PasswordInput,
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { useForm } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useEffect, useMemo, useState } from 'react'

interface Props {
  contactInfo: Contact
}

// Define the component as a function constant
const TabProfile: React.FC<Props> = ({ contactInfo }) => {
  const wa = useWa()
  const [showModalCustomField, modalCustomField] = useDisclosure(false)
  const [showModalCreateLabel, modalCreateLabel] = useDisclosure(false)

  const customFields = useLiveQuery(async () => {
    if (_.isEmpty(contactInfo) || !contactInfo.id) return []
    return await CustomFieldModel.getByContactId(contactInfo.id)
  }, [contactInfo])

  const customFieldsForm = useForm({
    initialValues: { customFields: [] as any[] },
  })

  useEffect(() => {
    if (!_.isEmpty(customFields)) {
      customFieldsForm.setFieldValue('customFields', customFields)
    }
  }, [customFields])

  const form = useForm({
    initialValues: { name: '', number: '' },
  })

  useEffect(() => {
    if (!_.isEmpty(contactInfo)) {
      form.setValues({
        name: contactInfo.name || '',
        number: contactInfo.number || '',
      })
    } else {
      form.reset()
    }
  }, [contactInfo])

  const allLabels = useLiveQuery(
    async () => await db.labels.where({ show: 1 }).toArray(),
    [],
  )

  const multiSelectLabelsData = useMemo(() => {
    return (
      allLabels?.map((label) => ({
        value: label.id.toString(),
        label: label.label,
      })) || []
    )
  }, [allLabels])

  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([])

  useEffect(() => {
    if (allLabels && wa.activeChat?.formattedNumber) {
      const contactNumber = wa.activeChat.formattedNumber
      const currentSelectedIds =
        allLabels
          .filter(
            (label) => label.numbers && label.numbers.includes(contactNumber),
          )
          .map((label) => label.id.toString()) || []
      setSelectedLabelIds(currentSelectedIds)
    } else {
      setSelectedLabelIds([])
    }
  }, [allLabels, wa.activeChat, contactInfo])

  const handleLabelChange = async (newSelectedIds: string[]) => {
    if (!allLabels || !wa.activeChat?.formattedNumber || !contactInfo?.id)
      return
    const contactNumber = wa.activeChat.formattedNumber
    const previousSelectedIds = [...selectedLabelIds]

    for (const label of allLabels) {
      const labelIdStr = label.id.toString()
      const isNowSelected = newSelectedIds.includes(labelIdStr)
      const wasPreviouslySelected = previousSelectedIds.includes(labelIdStr)
      let currentNumbers = Array.isArray(label.numbers)
        ? [...label.numbers]
        : []

      if (isNowSelected && !wasPreviouslySelected) {
        if (!currentNumbers.includes(contactNumber)) {
          currentNumbers.push(contactNumber)
          await db.labels.update(label.id, { numbers: currentNumbers })
          await ContactActivityModel.add(
            contactInfo.id,
            'Label',
            `Label "${label.label}" added.`,
          )
        }
      } else if (!isNowSelected && wasPreviouslySelected) {
        const index = currentNumbers.indexOf(contactNumber)
        if (index > -1) {
          currentNumbers.splice(index, 1)
          await db.labels.update(label.id, { numbers: currentNumbers })
          await ContactActivityModel.add(
            contactInfo.id,
            'Label',
            `Label "${label.label}" removed.`,
          )
        }
      }
    }
    setSelectedLabelIds(newSelectedIds)
  }

  const handleUpdateValue = async (
    contactId: number,
    customFieldId: number,
    value: any,
  ) => {
    await CustomFieldModel.updateValue(contactId, customFieldId, value)
  }
  const renderText = (field: any, index: number, contactId: number) => (
    <TextInput
      key={field.id}
      label={field.name}
      value={customFieldsForm.values.customFields[index]?.value || ''}
      onChange={(event) =>
        customFieldsForm.setFieldValue(
          `customFields.${index}.value`,
          event.currentTarget.value,
        )
      }
      onBlur={async () =>
        await handleUpdateValue(
          contactId,
          field.id,
          customFieldsForm.values.customFields[index]?.value,
        )
      }
    />
  )
  const renderPassword = (field: any, index: number, contactId: number) => (
    <PasswordInput
      key={field.id}
      label={field.name}
      value={customFieldsForm.values.customFields[index]?.value || ''}
      onChange={(event) => {
        customFieldsForm.setFieldValue(
          `customFields.${index}.value`,
          event.currentTarget.value,
        )
      }}
      onBlur={async () => {
        await handleUpdateValue(
          contactId,
          field.id,
          customFieldsForm.values.customFields[index]?.value,
        )
      }}
    />
  )
  const renderTextarea = (field: any, index: number, contactId: number) => (
    <Textarea
      key={field.id}
      label={field.name}
      value={customFieldsForm.values.customFields[index]?.value || ''}
      onChange={(event) => {
        customFieldsForm.setFieldValue(
          `customFields.${index}.value`,
          event.currentTarget.value,
        )
      }}
      onBlur={async () => {
        await handleUpdateValue(
          contactId,
          field.id,
          customFieldsForm.values.customFields[index]?.value,
        )
      }}
      autosize
      minRows={2}
    />
  )
  const renderDate = (field: any, index: number, contactId: number) => {
    let dateValue = customFieldsForm.values.customFields[index]?.value
    if (dateValue && typeof dateValue === 'string') {
      dateValue = new Date(dateValue)
    } else if (!(dateValue instanceof Date)) {
      dateValue = null
    }
    return (
      <DatePickerInput
        key={field.id}
        label={field.name}
        value={dateValue}
        onChange={async (date) => {
          customFieldsForm.setFieldValue(`customFields.${index}.value`, date)
          await handleUpdateValue(contactId, field.id, date)
        }}
      />
    )
  }
  const renderSelect = (field: any, index: number, contactId: number) => (
    <Select
      key={field.id}
      label={field.name}
      data={field.options || []}
      value={customFieldsForm.values.customFields[index]?.value || null}
      onChange={async (selectedValue) => {
        customFieldsForm.setFieldValue(
          `customFields.${index}.value`,
          selectedValue,
        )
        await handleUpdateValue(contactId, field.id, selectedValue)
      }}
      clearable
    />
  )
  const renderToggle = (field: any, index: number, contactId: number) => {
    const currentValue = customFieldsForm.values.customFields[index]?.value
    const isChecked = currentValue === true || currentValue === 'true'
    return (
      <Group key={field.id} justify="space-between" mt="xs" wrap="nowrap">
        <Switch
          labelPosition="left"
          style={{ flex: 1 }}
          label={field.name}
          checked={isChecked}
          onChange={async (event) => {
            const newValue = event.currentTarget.checked
            customFieldsForm.setFieldValue(
              `customFields.${index}.value`,
              newValue,
            )
            await handleUpdateValue(contactId, field.id, newValue)
          }}
        />
      </Group>
    )
  }
  const renderCustomField = (field: any, index: number) => {
    if (!contactInfo?.id) return null
    const contactId = contactInfo.id
    switch (field.type) {
      case 'text':
        return renderText(field, index, contactId)
      case 'textarea':
        return renderTextarea(field, index, contactId)
      case 'password':
        return renderPassword(field, index, contactId)
      case 'date':
        return renderDate(field, index, contactId)
      case 'select':
        return renderSelect(field, index, contactId)
      case 'toggle':
        return renderToggle(field, index, contactId)
      default:
        return null
    }
  }

  return (
    <>
      <Stack p="md" gap="md">
        <Group justify="end">
          <Button size="xs" variant="light" onClick={modalCustomField.toggle}>
            Manage Custom Fields
          </Button>
        </Group>
        <TextInput label="Name" {...form.getInputProps('name')} />
        <TextInput value={form.values.number} label="Number" readOnly />
        {!_.isEmpty(wa.activeChat?.formattedNumber) &&
          allLabels &&
          allLabels.length > 0 && (
            <MultiSelect
              label={
                <Group justify="space-between" w="100%">
                  <Text fw={500}>Labels</Text>
                  <ActionIcon
                    variant="subtle"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      modalCreateLabel.open()
                    }}
                    title="Add new label"
                  >
                    <Icon icon="tabler:plus" />
                  </ActionIcon>
                </Group>
              }
              placeholder="Select labels"
              data={multiSelectLabelsData}
              value={selectedLabelIds}
              onChange={handleLabelChange}
              searchable
              clearable
            />
          )}
        {customFields?.map((field, index) => renderCustomField(field, index))}
      </Stack>
      <ModalCustomField
        opened={showModalCustomField}
        onClose={modalCustomField.close}
      />
      <ModalCreateUpdateLabel
        opened={showModalCreateLabel}
        onClose={modalCreateLabel.close}
      />
    </>
  )
}

// Ensure the export is a clean default export
export default TabProfile
