// src/components/Pages/Broadcast/Modal/ModalCreateUpdateSegment.tsx
import Modal from '@/components/Modal/Modal'
import { Operator } from '@/constants'
import db, { type Contact, type Segment, type SegmentRule } from '@/libs/db' // ++ MODIFIED: Import Contact type
import SegmentModel from '@/models/SegmentModel'
import toast from '@/utils/toast'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Center,
  Grid,
  Group,
  Loader,
  MultiSelect,
  Popover,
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
import { useDisclosure } from '@mantine/hooks' // ++ ADDED: Import useDisclosure for the preview modal
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useEffect, useMemo, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import ModalPreviewMatchedContacts from './ModalPreviewMatchedContacts' // ++ ADDED: Import the new preview modal

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: () => void
  data?: Segment | null
}

// Sub-component for rendering and managing a single rule in the builder UI (No changes here)
const SegmentRuleComponent = ({ rule, index, form, onDelete, sources }) => {
  const [selectedType, setSelectedType] = useState(rule.type)
  const sourceOptions = useMemo(() => {
    if (!sources || !selectedType) return []
    if (selectedType === 'label') {
      return (
        sources[selectedType]?.map((item: any) => ({
          value: item.id.toString(),
          label: item.label,
        })) || []
      )
    }
    return (
      sources[selectedType]?.map((item: any) => ({
        value: item.id.toString(),
        label: item.name,
      })) || []
    )
  }, [selectedType, sources])

  const operatorOptions = useMemo(() => {
    const sourceId = rule.sourceId
    if (
      !sources ||
      !selectedType ||
      !sourceId ||
      (Array.isArray(sourceId) && sourceId.length === 0)
    )
      return []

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

  const renderValueInput = () => {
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

    if ([Operator.IS_CHECKED, Operator.IS_UNCHECKED].includes(rule.operator)) {
      return null
    }

    if (fieldType === 'select') {
      return (
        <Select
          placeholder="Value"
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
    if (fieldType === 'date' || fieldType === 'datetime') {
      return (
        <DatePickerInput
          placeholder="Value"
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

    if (fieldType === 'currency' || fieldType === 'rating') {
      return (
        <TextInput
          placeholder="Value"
          type="number"
          style={{ flex: 1 }}
          {...form.getInputProps(`rules.${index}.value`)}
        />
      )
    }

    return (
      <TextInput
        placeholder="Value"
        style={{ flex: 1 }}
        {...form.getInputProps(`rules.${index}.value`)}
      />
    )
  }

  return (
    <Group
      p="xs"
      style={{
        border: '1px solid #dee2e6',
        borderRadius: 'var(--mantine-radius-md)',
      }}
      wrap="nowrap"
    >
      <Select
        placeholder="Type"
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
          form.setFieldValue(`rules.${index}.sourceId`, isLabel ? [] : '')
          form.setFieldValue(`rules.${index}.sourceName`, '')
          form.setFieldValue(`rules.${index}.operator`, '')
          form.setFieldValue(`rules.${index}.value`, '')
          setSelectedType(value)
        }}
        style={{ width: '200px' }}
      />
      <Select
        placeholder="Condition"
        data={operatorOptions}
        disabled={
          !rule.sourceId ||
          (Array.isArray(rule.sourceId) && rule.sourceId.length === 0)
        }
        {...form.getInputProps(`rules.${index}.operator`)}
        style={{ width: '200px' }}
      />
      {renderValueInput()}
      {selectedType === 'label' ? (
        <MultiSelect
          placeholder="Source"
          data={sourceOptions}
          searchable
          disabled={!selectedType}
          {...form.getInputProps(`rules.${index}.sourceId`)}
          style={{ flex: 1 }}
        />
      ) : (
        <Select
          placeholder="Source"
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
          style={{ flex: 1 }}
        />
      )}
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

  // ++ START: ADDED - State management for evaluation and preview modal
  const [matchCount, setMatchCount] = useState<number | null>(null)
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false)
  const [matchedContacts, setMatchedContacts] = useState<Contact[]>([])
  const [showPreviewModal, previewModalHandlers] = useDisclosure(false)
  // ++ END: ADDED

  const [allLabels, allCustomFields] = useLiveQuery(
    async () => {
      const labels = (await db.labels.where('custom').equals(1).toArray()) ?? []
      const customFields = (await db.customFields.toArray()) ?? []
      return [labels, customFields]
    },
    [],
    [[], []],
  ) || [[], []]

  const ruleSources = useMemo(
    () => ({
      label: allLabels,
      customField: allCustomFields,
    }),
    [allLabels, allCustomFields],
  )

  // ++ MODIFIED: This useEffect now also fetches and stores the matched contacts for the preview.
  useEffect(() => {
    if (!opened || form.values.rules.length === 0) {
      setMatchCount(null)
      setMatchedContacts([])
      return
    }

    const isAnyRuleIncomplete = form.values.rules.some(
      (rule) => !rule.type || !rule.sourceId || !rule.operator,
    )

    if (isAnyRuleIncomplete) {
      setMatchCount(null)
      setMatchedContacts([])
      return
    }

    setIsEvaluating(true)
    setMatchCount(null)
    setMatchedContacts([])

    const debounceTimer = setTimeout(() => {
      const segmentToEvaluate: Segment = {
        id: data?.id || 0,
        name: form.values.name,
        rules: form.values.rules,
        description: form.values.description,
      }
      SegmentModel.evaluateSegment(segmentToEvaluate)
        .then((contacts) => {
          setMatchCount(contacts.length)
          setMatchedContacts(contacts) // Store the actual contacts
        })
        .catch((err) => {
          console.error('Segment evaluation failed:', err)
          setMatchCount(null)
          setMatchedContacts([]) // Clear on error
        })
        .finally(() => {
          setIsEvaluating(false)
        })
    }, 750)

    return () => clearTimeout(debounceTimer)
  }, [
    form.values.rules,
    opened,
    data,
    form.values.name,
    form.values.description,
  ])

  // ++ MODIFIED: This useEffect now also resets the matched contacts state.
  useEffect(() => {
    if (data && opened) {
      form.setValues({
        name: data.name,
        description: data.description || '',
        rules: data.rules,
      })
    } else {
      form.reset()
      setMatchCount(null)
      setIsEvaluating(false)
      setMatchedContacts([]) // Reset matched contacts on close/open
    }
  }, [data, opened])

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

  const handleDeleteRule = (index: number) => {
    form.removeListItem('rules', index)
  }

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
      toast.error('An error occurred while saving the segment.')
    }
  }

  // ++ MODIFIED: This function now renders a "Preview" button alongside the match count.
  const renderEvaluationStatus = () => {
    return (
      <Group justify="flex-start" align="center" mt="md" miw={250}>
        {isEvaluating && (
          <>
            <Loader size="xs" />
            <Text size="sm" c="dimmed">
              Evaluating rules...
            </Text>
          </>
        )}
        {!isEvaluating && matchCount !== null && (
          <Group gap="sm">
            <Text size="sm" c="teal" fw={500}>
              <Icon
                icon="tabler:users-check"
                style={{ verticalAlign: 'middle', marginRight: '4px' }}
              />
              This segment matches {matchCount} contact(s).
            </Text>
            {matchCount > 0 && (
              <Button
                size="compact-xs"
                variant="light"
                onClick={previewModalHandlers.open}
              >
                Preview
              </Button>
            )}
          </Group>
        )}
      </Group>
    )
  }

  return (
    <>
      <Modal opened={opened} onClose={onClose} w={1100} withCloseButton>
        <Stack p={'sm'}>
          <TextInput
            label={
              <Group gap="xs">
                <Text fw={500}>Segment Name</Text>
                <Popover width={350} position="top" withArrow shadow="md">
                  <Popover.Target>
                    <ActionIcon variant="transparent" radius="xl" size="sm">
                      <Icon icon="tabler:help-circle" />
                    </ActionIcon>
                  </Popover.Target>
                  <Popover.Dropdown style={{ pointerEvents: 'none' }}>
                    <Text size="sm">
                      A Dynamic Segment is a smart list of contacts that
                      automatically updates based on the rules you define below.
                      Use segments to target specific audiences for your
                      broadcasts without manually selecting contacts each time.
                    </Text>
                  </Popover.Dropdown>
                </Popover>
              </Group>
            }
            placeholder="e.g., High-Value Leads"
            required
            {...form.getInputProps('name')}
          />
          <TextInput
            label="Description (Optional)"
            placeholder="e.g., Contacts with deal value over $1000"
            {...form.getInputProps('description')}
          />

          <Stack gap={10}>
            <Group justify="flex-end">
              <Button
                leftSection={
                  <Icon
                    icon="tabler:plus"
                    style={{ width: rem(16), height: rem(16) }}
                  />
                }
                size="xs"
                variant="light"
                onClick={handleAddRule}
              >
                Add Rule
              </Button>
            </Group>
            <ScrollArea h={300}>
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
          </Stack>

          <Group justify="space-between" align="center" mt="xl">
            {renderEvaluationStatus()}
            <Group>
              <Button variant="default" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>
                {data ? 'Save Changes' : 'Create Segment'}
              </Button>
            </Group>
          </Group>
        </Stack>
      </Modal>

      {/* ++ ADDED: Render the new preview modal */}
      <ModalPreviewMatchedContacts
        opened={showPreviewModal}
        onClose={previewModalHandlers.close}
        contacts={matchedContacts}
      />
    </>
  )
}

export default ModalCreateUpdateSegment
