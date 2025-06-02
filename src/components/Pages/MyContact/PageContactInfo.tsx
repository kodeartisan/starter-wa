import LayoutPage from '@/components/Layout/LayoutPage'
import useWa from '@/hooks/useWa'
import db from '@/libs/db'
import CustomFieldModel from '@/models/CustomFieldModel'
import {
  Button,
  Group,
  Select,
  Switch,
  Textarea,
  TextInput,
} from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { useForm } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useEffect } from 'react'
import ModalCustomField from './Modal/ModalCustomField'

const PageContactInfo: React.FC = () => {
  const wa = useWa()
  const [showModalCustomField, modalCustomField] = useDisclosure(false)

  const contactInfo = useLiveQuery(async () => {
    if (_.isEmpty(wa.activeChat)) return {}
    return (
      (await db.contacts.where({ number: wa.activeChat.number }).first()) ?? {}
    )
  }, [wa.activeChat])

  const customFields = useLiveQuery(async () => {
    if (_.isEmpty(contactInfo)) return []
    //@ts-ignore
    return await CustomFieldModel.getByContactId(contactInfo.id)
  }, [contactInfo])

  const customFieldsForm = useForm({
    initialValues: {
      customFields: [] as any[],
    },
  })

  useEffect(() => {
    if (!_.isEmpty(customFields)) {
      console.log('customFields', customFields)
      customFieldsForm.setFieldValue('customFields', customFields)
    }
  }, [customFields])

  const form = useForm({})
  useEffect(() => {
    if (_.isEmpty(contactInfo)) return
    form.setValues(contactInfo)
  }, [contactInfo])

  const handleUpdateValue = async (
    contactId: number,
    customFieldId: number,
    value: any,
  ) => {
    await CustomFieldModel.updateValue(contactId, customFieldId, value)
  }

  const renderCustomField = (field: any, index: number) => {
    switch (field.type) {
      case 'text':
        return renderText(field, index)
      case 'textarea':
        return renderTextarea(field, index)
      case 'date':
        return renderDate(field, index)
      case 'select':
        return renderSelect(field, index)
      case 'toggle':
        return renderToggle(field, index)
      default:
        break
    }
  }

  const renderText = (field: any, index: number) => {
    return (
      <TextInput
        key={field.id}
        label={field.name}
        value={customFieldsForm.values.customFields[index]?.value || ''}
        type={'text'}
        onChange={(event) => {
          customFieldsForm.setFieldValue(
            `customFields.${index}.value`,
            event.currentTarget.value,
          )
        }}
        onBlur={async () => {
          await handleUpdateValue(
            //@ts-ignore
            contactInfo.id,
            field.id,
            customFieldsForm.values.customFields[index]?.value,
          )
        }}
      />
    )
  }

  const renderTextarea = (field: any, index: number) => {
    return (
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
            //@ts-ignore
            contactInfo.id,
            field.id,
            customFieldsForm.values.customFields[index]?.value,
          )
        }}
        autosize
        minRows={2}
      />
    )
  }

  const renderDate = (field: any, index: number) => {
    return (
      <DatePickerInput
        key={field.id}
        label={field.name}
        value={customFieldsForm.values.customFields[index]?.value}
        onChange={async (date) => {
          customFieldsForm.setFieldValue(`customFields.${index}.value`, date)
          await handleUpdateValue(
            //@ts-ignore
            contactInfo.id,
            field.id,
            date,
          )
        }}
      />
    )
  }

  const renderSelect = (field: any, index: number) => {
    return (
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

          await handleUpdateValue(
            //@ts-ignore
            contactInfo.id,
            field.id,
            selectedValue,
          )
        }}
        clearable
      />
    )
  }

  const renderToggle = (field: any, index: number) => {
    const currentValue = customFieldsForm.values.customFields[index]?.value
    const isChecked = currentValue === true

    return (
      <Group key={field.id} justify="space-between" mt="xs" wrap="nowrap">
        <Switch
          label={field.name}
          checked={isChecked}
          withThumbIndicator={false}
          labelPosition="left"
          onChange={async (event) => {
            const newValue = event.currentTarget.checked
            customFieldsForm.setFieldValue(
              `customFields.${index}.value`,
              newValue,
            )
            await handleUpdateValue(
              //@ts-ignore
              contactInfo.id,
              field.id,
              newValue,
            )
          }}
        />
      </Group>
    )
  }

  return (
    <>
      <LayoutPage title="Contact Info" width={400}>
        <Group justify="end">
          <Button size="xs" variant="light" onClick={modalCustomField.toggle}>
            Custom field
          </Button>
        </Group>
        <TextInput label="Name" {...form.getInputProps('name')} />
        <TextInput value={form.values.number} label="Number" />
        {customFields?.map(renderCustomField)}
      </LayoutPage>

      <ModalCustomField
        opened={showModalCustomField}
        onClose={modalCustomField.close}
      />
    </>
  )
}

export default PageContactInfo
