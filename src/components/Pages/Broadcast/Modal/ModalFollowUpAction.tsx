// src/components/Pages/Broadcast/Modal/ModalFollowUpAction.tsx
import Modal from '@/components/Modal/Modal'
import { Status } from '@/constants'
import type { Broadcast, CustomField, Label } from '@/libs/db'
import db from '@/libs/db'
import ContactActivityModel from '@/models/ContactActivityModel'
import { Icon } from '@iconify/react'
import {
  Alert,
  Button,
  Center,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { useForm } from '@mantine/form'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useMemo, useState } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  broadcast: Broadcast | null
}

const ModalFollowUpAction: React.FC<Props> = ({
  opened,
  onClose,
  broadcast,
}) => {
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [labels, customFields] = useLiveQuery(async () => {
    const allLabels = await db.labels.where('custom').equals(1).toArray()
    const allCustomFields = await db.customFields.toArray()
    return [allLabels, allCustomFields]
  }, []) || [[], []]

  const form = useForm({
    initialValues: {
      targetStatus: Status.SUCCESS,
      actionType: '',
      labelId: '',
      customFieldId: '',
      customFieldValue: '' as any,
    },
    // ++ MODIFIED: Switched to field-level validation
    validate: {
      actionType: (value) => (!value ? 'Action type is required.' : null),
      labelId: (value, values) =>
        values.actionType === 'add_label' && !value
          ? 'Please select a label.'
          : null,
      customFieldId: (value, values) =>
        values.actionType === 'update_custom_field' && !value
          ? 'Please select a custom field.'
          : null,
      customFieldValue: (value, values) =>
        values.actionType === 'update_custom_field' && !value
          ? 'A value is required.'
          : null,
    },
  })

  const labelOptions = useMemo(
    () =>
      labels?.map((label: Label) => ({
        value: label.id.toString(),
        label: label.label,
      })) || [],
    [labels],
  )

  const customFieldOptions = useMemo(
    () =>
      customFields?.map((field: CustomField) => ({
        value: field.id.toString(),
        label: field.name,
      })) || [],
    [customFields],
  )

  const selectedCustomField = useMemo(() => {
    if (!form.values.customFieldId) return null
    return customFields?.find(
      (cf) => cf.id.toString() === form.values.customFieldId,
    )
  }, [customFields, form.values.customFieldId])

  const handleClose = () => {
    form.reset()
    setError(null)
    setIsProcessing(false)
    onClose()
  }

  const handleSubmit = async () => {
    if (!broadcast || form.validate().hasErrors) return
    setIsProcessing(true)
    setError(null)

    try {
      const targetContacts = await db.broadcastContacts
        .where({ broadcastId: broadcast.id, status: form.values.targetStatus })
        .toArray()

      if (targetContacts.length === 0) {
        setError(
          `No contacts found with status "${form.values.targetStatus}" for this broadcast.`,
        )
        setIsProcessing(false)
        return
      }

      const contactNumbers = targetContacts.map((c) => c.number)
      const crmContacts = await db.contacts
        .where('number')
        .anyOf(contactNumbers)
        .toArray()
      const crmContactIds = crmContacts.map((c) => c.id)

      await db.transaction(
        'rw',
        db.labels,
        db.contacts,
        db.contactCustomFields,
        db.contactActivities,
        async () => {
          if (form.values.actionType === 'add_label') {
            const labelId = Number(form.values.labelId)
            const label = await db.labels.get(labelId)
            if (!label) throw new Error('Selected label not found.')

            const updatedNumbers = _.uniq([
              ...(label.numbers || []),
              ...contactNumbers,
            ])
            await db.labels.update(labelId, { numbers: updatedNumbers })

            for (const contact of crmContacts) {
              await ContactActivityModel.add(
                contact.id,
                'Label',
                `Added to label "${label.label}" via broadcast follow-up.`,
              )
            }
          } else if (form.values.actionType === 'update_custom_field') {
            const customFieldId = Number(form.values.customFieldId)
            if (!selectedCustomField)
              throw new Error('Selected custom field not found.')

            for (const contactId of crmContactIds) {
              const existingValue = await db.contactCustomFields
                .where({ contactId, customFieldId })
                .first()

              if (existingValue) {
                await db.contactCustomFields.update(existingValue.id, {
                  value: form.values.customFieldValue,
                })
              } else {
                await db.contactCustomFields.add({
                  contactId,
                  customFieldId,
                  value: form.values.customFieldValue,
                })
              }
              await ContactActivityModel.add(
                contactId,
                'Broadcast',
                `Custom field "${selectedCustomField.name}" updated to "${form.values.customFieldValue}" via follow-up.`,
              )
            }
          }
        },
      )
      alert('Follow-up action completed successfully!')
      handleClose()
    } catch (err: any) {
      console.error('Failed to execute follow-up action:', err)
      setError(err.message || 'An unexpected error occurred.')
    } finally {
      setIsProcessing(false)
    }
  }

  const renderCustomFieldValueInput = () => {
    if (!selectedCustomField) return null
    switch (selectedCustomField.type) {
      case 'date':
      case 'datetime':
        return (
          <DatePickerInput
            label="Value"
            placeholder="Select a date"
            value={
              form.values.customFieldValue
                ? new Date(form.values.customFieldValue)
                : null
            }
            onChange={(date) =>
              form.setFieldValue(
                'customFieldValue',
                //@ts-ignore
                date ? date.toISOString() : '',
              )
            }
            required
            error={form.errors.customFieldValue}
          />
        )
      default:
        return (
          <TextInput
            label="Value"
            placeholder="Enter the value to set"
            {...form.getInputProps('customFieldValue')}
            required
          />
        )
    }
  }

  return (
    <Modal opened={opened} onClose={handleClose} w={600} withCloseButton>
      <Stack p="sm">
        <Center>
          <Title order={3}>Create Follow-up Action</Title>
        </Center>
        <Text c="dimmed" ta="center" size="sm">
          Automatically update your CRM based on the results of the "{' '}
          {broadcast?.name || 'broadcast'}" campaign.
        </Text>
        {error && (
          <Alert
            title="Action Failed"
            color="red"
            icon={<Icon icon="tabler:alert-circle" />}
          >
            {error}
          </Alert>
        )}
        <Stack>
          <Select
            label="For recipients who..."
            data={[
              { value: Status.SUCCESS, label: 'Received Successfully' },
              { value: Status.FAILED, label: 'Failed to Receive' },
            ]}
            {...form.getInputProps('targetStatus')}
          />
          <Select
            label="Perform this action..."
            placeholder="Choose an action"
            data={[
              { value: 'add_label', label: 'Add a Label' },
              {
                value: 'update_custom_field',
                label: 'Update a Custom Field',
              },
            ]}
            onChange={(value) => {
              form.setFieldValue('actionType', value || '')
              form.setFieldValue('labelId', '')
              form.setFieldValue('customFieldId', '')
              form.setFieldValue('customFieldValue', '')
            }}
            value={form.values.actionType}
            error={form.errors.actionType}
          />

          {form.values.actionType === 'add_label' && (
            <Select
              label="Label to Add"
              placeholder="Select a label"
              data={labelOptions}
              searchable
              {...form.getInputProps('labelId')}
            />
          )}

          {form.values.actionType === 'update_custom_field' && (
            <>
              <Select
                label="Custom Field to Update"
                placeholder="Select a field"
                data={customFieldOptions}
                searchable
                onChange={(value) => {
                  form.setFieldValue('customFieldId', value || '')
                  // FIX: Resetting the value to null is more robust than an empty string ('')
                  // as it works consistently for all input types (text, date, etc.).
                  form.setFieldValue('customFieldValue', null)
                }}
                value={form.values.customFieldId}
                error={form.errors.customFieldId}
              />
              {renderCustomFieldValueInput()}
            </>
          )}
        </Stack>
        <Group justify="flex-end" mt="xl">
          <Button
            variant="default"
            onClick={handleClose}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            loading={isProcessing}
            disabled={!form.values.actionType}
            leftSection={<Icon icon="tabler:bolt" />}
          >
            Execute Action
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalFollowUpAction
