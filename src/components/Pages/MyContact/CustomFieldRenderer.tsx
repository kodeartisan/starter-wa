// src/components/Pages/MyContact/Tabs/CustomFieldRenderer.tsx
import {
  Group,
  NumberInput,
  PasswordInput,
  Rating,
  Select,
  Switch,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core'
import { DatePickerInput, DateTimePicker } from '@mantine/dates'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  field: any
  index: number
  form: UseFormReturnType<any, (values: any) => any>
  contactId: number
  onValueChange: (contactId: number, customFieldId: number, value: any) => void
}

/**
 * @component CustomFieldRenderer
 * @description A dedicated component to render the correct input field based on the custom field's type.
 * This highly complex logic was extracted from TabProfile to simplify it.
 */
const CustomFieldRenderer: React.FC<Props> = ({
  field,
  index,
  form,
  contactId,
  onValueChange,
}) => {
  const handleBlur = () => {
    onValueChange(contactId, field.id, form.values.customFields[index]?.value)
  }

  const handleChange = (newValue: any) => {
    form.setFieldValue(`customFields.${index}.value`, newValue)
  }

  const handleDateChange = async (date: Date | null) => {
    handleChange(date)
    // For date pickers, we can trigger the update on change for a better UX
    onValueChange(contactId, field.id, date)
  }

  const handleSwitchChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const newValue = event.currentTarget.checked
    handleChange(newValue)
    onValueChange(contactId, field.id, newValue)
  }

  switch (field.type) {
    case 'text':
      return (
        <TextInput
          key={field.id}
          label={field.name}
          value={form.values.customFields[index]?.value || ''}
          onChange={(event) => handleChange(event.currentTarget.value)}
          onBlur={handleBlur}
        />
      )
    case 'textarea':
      return (
        <Textarea
          key={field.id}
          label={field.name}
          value={form.values.customFields[index]?.value || ''}
          onChange={(event) => handleChange(event.currentTarget.value)}
          onBlur={handleBlur}
          autosize
          minRows={2}
        />
      )
    case 'currency':
      const config = field.config || {}
      return (
        <NumberInput
          key={field.id}
          label={field.name}
          description={config.description}
          placeholder="Enter value"
          value={form.values.customFields[index]?.value ?? ''}
          onChange={handleChange}
          onBlur={handleBlur}
          min={config.min}
          max={config.max}
          thousandSeparator={config.separator}
          leftSection={
            config.currencySymbol ? (
              <Text>{config.currencySymbol}</Text>
            ) : undefined
          }
        />
      )
    case 'date':
      let dateValue = form.values.customFields[index]?.value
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
          //@ts-ignore
          onChange={handleDateChange}
        />
      )
    case 'datetime':
      let dateTimeValue = form.values.customFields[index]?.value
      if (dateTimeValue && typeof dateTimeValue === 'string') {
        dateTimeValue = new Date(dateTimeValue)
      } else if (!(dateTimeValue instanceof Date)) {
        dateTimeValue = null
      }
      return (
        <DateTimePicker
          key={field.id}
          label={field.name}
          value={dateTimeValue}
          //@ts-ignore
          onChange={handleDateChange}
        />
      )
    case 'select':
      return (
        <Select
          key={field.id}
          label={field.name}
          data={field.config?.options || []}
          value={form.values.customFields[index]?.value || null}
          onChange={async (selectedValue) => {
            handleChange(selectedValue)
            onValueChange(contactId, field.id, selectedValue)
          }}
          clearable
        />
      )
    case 'rating':
      const value = form.values.customFields[index]?.value
      const ratingValue = typeof value === 'number' ? value : 0
      return (
        <Group key={field.id} justify="space-between" mt="xs" wrap="nowrap">
          <Text size="sm" fw={500}>
            {field.name}
          </Text>
          <Rating
            value={ratingValue}
            onChange={async (newValue) => {
              handleChange(newValue)
              onValueChange(contactId, field.id, newValue)
            }}
          />
        </Group>
      )
    case 'toggle':
      const currentValue = form.values.customFields[index]?.value
      const isChecked = currentValue === true || currentValue === 1
      return (
        <Group key={field.id} justify="space-between" mt="xs" wrap="nowrap">
          <Switch
            labelPosition="left"
            style={{ flex: 1 }}
            label={field.name}
            checked={isChecked}
            onChange={handleSwitchChange}
          />
        </Group>
      )
    default:
      return null
  }
}

export default CustomFieldRenderer
