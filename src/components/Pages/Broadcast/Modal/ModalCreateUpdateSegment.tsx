// src/components/Pages/Broadcast/Modal/ModalCreateUpdateSegment.tsx
import Modal from '@/components/Modal/Modal'
import { Operator } from '@/constants'
import db, { type Segment, type SegmentRule } from '@/libs/db'
import SegmentModel from '@/models/SegmentModel'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Center,
  Grid,
  Group,
  MultiSelect,
  rem,
  ScrollArea,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { useForm } from '@mantine/form'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useEffect, useMemo, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: () => void
  data?: Segment | null
}

// Sub-component for rendering and managing a single rule in the builder UI
const SegmentRuleComponent = ({ rule, index, form, onDelete, sources }) => {
  const [selectedType, setSelectedType] = useState(rule.type)

  // Memoize source options (labels, custom fields, tasks) based on the selected type
  const sourceOptions = useMemo(() => {
    if (!sources || !selectedType) return []
    // FIX: Changed item.name to item.label for the 'label' type source.
    if (selectedType === 'label') {
      return (
        sources[selectedType]?.map((item: any) => ({
          value: item.id.toString(),
          label: item.label, // <-- Perubahan di sini
        })) || []
      )
    }
    return (
      sources[selectedType]?.map((item: any) => ({
        value: item.id.toString(),
        label: item.name, // This is correct for other types like 'customField'
      })) || []
    )
  }, [selectedType, sources])

  // Memoize operator options based on the selected source's type
  const operatorOptions = useMemo(() => {
    const sourceId = rule.sourceId
    if (
      !sources ||
      !selectedType ||
      !sourceId ||
      (Array.isArray(sourceId) && sourceId.length === 0)
    )
      return []

    // Use the specific field type for custom fields, otherwise use the rule type
    const type =
      selectedType === 'customField'
        ? sources[selectedType]?.find((s: any) => s.id.toString() === sourceId)
            ?.type || selectedType
        : selectedType

    switch (type) {
      case 'label':
        return [
          { value: Operator.IS, label: 'Is' },
          { value: Operator.IS_NOT, label: 'Is Not' },
        ]
      case 'text':
      case 'textarea':
      case 'select':
        return [
          { value: Operator.IS, label: 'Is' },
          { value: Operator.IS_NOT, label: 'Is Not' },
          { value: Operator.CONTAINS, label: 'Contains' },
          { value: Operator.NOT_CONTAINS, label: 'Does Not Contain' },
          { value: Operator.STARTS_WITH, label: 'Starts With' },
          { value: Operator.ENDS_WITH, label: 'Ends With' },
        ]
      case 'currency':
      case 'rating':
        return [
          { value: Operator.EQUALS, label: 'Equals' },
          { value: Operator.NOT_EQUALS, label: 'Does Not Equal' },
          { value: Operator.GREATER_THAN, label: 'Greater Than' },
          { value: Operator.LESS_THAN, label: 'Less Than' },
          {
            value: Operator.GREATER_THAN_OR_EQUAL,
            label: 'Greater Than or Equal To',
          },
          {
            value: Operator.LESS_THAN_OR_EQUAL,
            label: 'Less Than or Equal To',
          },
        ]
      case 'date':
      case 'datetime':
        return [
          { value: Operator.IS_ON, label: 'Is On' },
          { value: Operator.IS_NOT, label: 'Is Not On' },
          { value: Operator.IS_AFTER, label: 'Is After' },
          { value: Operator.IS_BEFORE, label: 'Is Before' },
        ]
      case 'toggle':
        return [
          { value: Operator.IS_CHECKED, label: 'Is Checked' },
          { value: Operator.IS_UNCHECKED, label: 'Is Unchecked' },
        ]
      default:
        return []
    }
  }, [selectedType, rule.sourceId, sources])

  // Renders the appropriate input field (text, date, select) for the rule's value
  const renderValueInput = () => {
    // MODIFIED: Hide value input for 'label' type
    if (selectedType === 'label') {
      return null
    }

    const sourceId = rule.sourceId
    if (
      !sourceId ||
      (Array.isArray(sourceId) && sourceId.length === 0) ||
      !operatorOptions.length
    )
      return null

    const source = sources[selectedType]?.find(
      (s: any) => s.id.toString() === sourceId,
    )
    if (!source) return null

    const fieldType = source.type || selectedType
    // Some operators don't require a value input
    if ([Operator.IS_CHECKED, Operator.IS_UNCHECKED].includes(rule.operator)) {
      return null
    }

    // For 'select' custom fields, show a dropdown with pre-defined options
    if (fieldType === 'select') {
      return (
        <Select
          label="Value"
          placeholder="Select value"
          data={
            source.config?.options.map((opt: any) => ({
              value: opt,
              label: opt,
            })) || []
          }
          style={{ flex: 1 }}
          {...form.getInputProps(`rules.${index}.value`)}
        />
      )
    }

    // For date/datetime fields, show a date picker
    if (fieldType === 'date' || fieldType === 'datetime') {
      return (
        <DatePickerInput
          label="Value"
          placeholder="Select date"
          style={{ flex: 1 }}
          value={
            form.values.rules[index].value
              ? new Date(form.values.rules[index].value)
              : null
          }
          onChange={(date) => form.setFieldValue(`rules.${index}.value`, date)}
        />
      )
    }

    // For numeric fields, show a number input
    if (fieldType === 'currency' || fieldType === 'rating') {
      return (
        <TextInput
          label="Value"
          placeholder="Enter a number"
          type="number"
          style={{ flex: 1 }}
          {...form.getInputProps(`rules.${index}.value`)}
        />
      )
    }

    // Default to a text input for other types
    return (
      <TextInput
        label="Value"
        placeholder="Enter value"
        style={{ flex: 1 }}
        {...form.getInputProps(`rules.${index}.value`)}
      />
    )
  }

  return (
    <Stack
      p="md"
      mt="sm"
      style={{
        border: '1px solid #dee2e6',
        borderRadius: 'var(--mantine-radius-md)',
      }}
    >
      <Group justify="space-between">
        <Text fw={500} size="sm">
          Rule #{index + 1}
        </Text>
        <Tooltip label="Delete Rule">
          <ActionIcon
            color="red"
            variant="subtle"
            onClick={() => onDelete(index)}
          >
            <Icon icon="tabler:trash" />
          </ActionIcon>
        </Tooltip>
      </Group>
      <Grid>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Select
            label="Type"
            placeholder="Select rule type"
            data={[
              { value: 'label', label: 'Label' },
              { value: 'customField', label: 'Custom Field' },
            ]}
            leftSection={
              <Icon
                icon={
                  rule.type === 'label'
                    ? 'tabler:tag'
                    : rule.type === 'customField'
                      ? 'tabler:list-details'
                      : 'tabler:question-mark'
                }
                width={18}
                height={18}
              />
            }
            {...form.getInputProps(`rules.${index}.type`)}
            onChange={(value) => {
              const isLabel = value === 'label'
              form.setFieldValue(`rules.${index}.type`, value)
              // MODIFIED: Set sourceId to empty array for labels
              form.setFieldValue(`rules.${index}.sourceId`, isLabel ? [] : '')
              form.setFieldValue(`rules.${index}.sourceName`, '')
              form.setFieldValue(`rules.${index}.operator`, '')
              form.setFieldValue(`rules.${index}.value`, '')
              setSelectedType(value)
            }}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          {/* MODIFIED: Use MultiSelect for 'label' type, otherwise use Select */}
          {selectedType === 'label' ? (
            <MultiSelect
              label="Source"
              placeholder="Select one or more labels"
              data={sourceOptions}
              searchable
              disabled={!selectedType}
              {...form.getInputProps(`rules.${index}.sourceId`)}
            />
          ) : (
            <Select
              label="Source"
              placeholder="Select source"
              data={sourceOptions}
              searchable
              disabled={!selectedType}
              {...form.getInputProps(`rules.${index}.sourceId`)}
              onChange={(value) => {
                form.setFieldValue(`rules.${index}.sourceId`, value)
                const sourceName =
                  sourceOptions.find((s: any) => s.value === value)?.label || ''
                form.setFieldValue(`rules.${index}.sourceName`, sourceName)
                form.setFieldValue(`rules.${index}.operator`, '')
                form.setFieldValue(`rules.${index}.value`, '')
              }}
            />
          )}
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Select
            label="Condition"
            placeholder="Select condition"
            data={operatorOptions}
            disabled={
              !rule.sourceId ||
              (Array.isArray(rule.sourceId) && rule.sourceId.length === 0)
            }
            {...form.getInputProps(`rules.${index}.operator`)}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>{renderValueInput()}</Grid.Col>
      </Grid>
    </Stack>
  )
}

// Main Modal Component
const ModalCreateUpdateSegment: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
  data,
}) => {
  const form = useForm({
    initialValues: {
      name: '',
      description: '',
      rules: [] as SegmentRule[],
    },
    validate: {
      name: (value) =>
        value.trim().length > 0 ? null : 'Segment name is required',
      rules: {
        type: (value) => (value ? null : 'Type is required'),
        sourceId: (value) => {
          if (Array.isArray(value) && value.length === 0)
            return 'Source is required'
          if (!value) return 'Source is required'
          return null
        },
        operator: (value) => (value ? null : 'Operator is required'),
      },
    },
  })

  // Live query to get all potential sources for rules
  const [allLabels, allCustomFields] =
    useLiveQuery(
      async () => {
        const labels =
          (await db.labels.where('custom').equals(1).toArray()) ?? []
        const customFields = (await db.customFields.toArray()) ?? []
        return [labels, customFields]
      },
      [],
      [[], []],
    ) || []

  // Memoize the sources to avoid re-calculating on every render
  const ruleSources = useMemo(
    () => ({
      label: allLabels,
      customField: allCustomFields,
    }),
    [allLabels, allCustomFields],
  )

  // Populate form with data when editing an existing segment
  useEffect(() => {
    if (data && opened) {
      form.setValues({
        name: data.name,
        description: data.description || '',
        rules: data.rules,
      })
    } else {
      form.reset()
    }
  }, [data, opened])

  // Add a new, empty rule to the form
  const handleAddRule = () => {
    form.insertListItem('rules', {
      id: uuidv4(),
      type: '' as any,
      sourceId: '',
      sourceName: '',
      operator: '',
      value: '',
    })
  }

  // Remove a rule from the form by its index
  const handleDeleteRule = (index: number) => {
    form.removeListItem('rules', index)
  }

  // Handle form submission (create or update)
  const handleSubmit = async () => {
    if (form.validate().hasErrors) {
      return
    }
    const segmentData = {
      name: form.values.name,
      description: form.values.description,
      rules: form.values.rules,
    }
    try {
      if (data?.id) {
        await SegmentModel.update(data.id, segmentData)
      } else {
        await SegmentModel.add(segmentData)
      }
      onSubmit()
      onClose()
    } catch (error) {
      console.error('Failed to save segment:', error)
      alert('An error occurred while saving the segment.')
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} w={900} withCloseButton>
      <Stack>
        <Center>
          <Title order={3}>{data ? 'Edit' : 'Create'} Dynamic Segment</Title>
        </Center>
        <TextInput
          label="Segment Name"
          placeholder="e.g., High-Value Leads"
          required
          {...form.getInputProps('name')}
        />
        <TextInput
          label="Description (Optional)"
          placeholder="e.g., Contacts with deal value over $1000"
          {...form.getInputProps('description')}
        />
        <ScrollArea h={250}>
          {form.values.rules.length > 0 ? (
            form.values.rules.map((rule, index) => (
              <SegmentRuleComponent
                key={rule.id}
                rule={rule}
                index={index}
                form={form}
                onDelete={handleDeleteRule}
                sources={ruleSources}
              />
            ))
          ) : (
            <Center>
              <Stack align="center" gap="sm">
                <Text c="dimmed">No rules added yet.</Text>
                <Text c="dimmed" size="sm">
                  Click "Add Rule" to begin building your segment.
                </Text>
              </Stack>
            </Center>
          )}
        </ScrollArea>
        <Group justify="flex-start" mt="md">
          <Button
            leftSection={
              <Icon
                icon="tabler:plus"
                style={{ width: rem(16), height: rem(16) }}
              />
            }
            variant="light"
            onClick={handleAddRule}
          >
            Add Rule
          </Button>
        </Group>
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>
            {data ? 'Save Changes' : 'Create Segment'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalCreateUpdateSegment
