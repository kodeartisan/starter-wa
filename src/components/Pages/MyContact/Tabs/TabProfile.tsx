// src/components/Pages/MyContact/Tabs/TabProfile.tsx
import ModalCustomField from '@/components/Pages/MyContact/Modal/ModalCustomField'
import db, { type Contact } from '@/libs/db'
import CustomFieldModel from '@/models/CustomFieldModel'
import { Button, Group, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useEffect } from 'react'
import CustomFieldRenderer from '../CustomFieldRenderer'

interface Props {
  contactInfo: Contact
}

const TabProfile: React.FC<Props> = ({ contactInfo }) => {
  const [showModalCustomField, modalCustomField] = useDisclosure(false)

  // Fetch custom fields for the current contact
  const customFields = useLiveQuery(async () => {
    if (_.isEmpty(contactInfo) || !contactInfo.id) return []
    return await CustomFieldModel.getByContactId(contactInfo.id)
  }, [contactInfo])

  // Form to manage custom field values
  const customFieldsForm = useForm<{ customFields: any[] }>({
    initialValues: { customFields: [] },
  })

  // Effect to set custom field values into the form when they are loaded
  useEffect(() => {
    if (!_.isEmpty(customFields)) {
      customFieldsForm.setFieldValue('customFields', customFields)
    }
  }, [customFields])

  // Form for basic contact info (name, number)
  const form = useForm({
    initialValues: { name: '', number: '' },
  })

  // Effect to populate basic info form when contactInfo changes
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

  // Updates a custom field value in the database
  const handleUpdateValue = async (
    contactId: number,
    customFieldId: number,
    value: any,
  ) => {
    await CustomFieldModel.updateValue(contactId, customFieldId, value)
  }

  // ++ MODIFIED: All `render` functions (renderText, renderCurrency, etc.) have been moved to CustomFieldRenderer.tsx
  // The main component is now much simpler.

  return (
    <>
      <Stack p="md">
        <Group justify="end">
          <Button size="xs" onClick={modalCustomField.toggle}>
            Manage Custom Fields
          </Button>
        </Group>
        <TextInput label="Name" {...form.getInputProps('name')} />
        <TextInput value={form.values.number} label="Number" readOnly />

        {/* ++ MODIFIED: Map over custom fields and use the dedicated renderer component */}
        {customFields?.map((field, index) => (
          <CustomFieldRenderer
            key={field.id}
            field={field}
            index={index}
            form={customFieldsForm}
            contactId={contactInfo.id}
            onValueChange={handleUpdateValue}
          />
        ))}
      </Stack>
      <ModalCustomField
        opened={showModalCustomField}
        onClose={modalCustomField.close}
      />
    </>
  )
}

export default TabProfile
