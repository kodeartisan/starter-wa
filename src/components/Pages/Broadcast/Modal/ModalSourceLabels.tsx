// src/components/Pages/Broadcast/Modal/ModalSourceLabels.tsx
import Modal from '@/components/Modal/Modal'
import db, { type Label } from '@/libs/db'
import { Button, Center, Group, MultiSelect, Stack, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useMemo } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (recipients: any[]) => void
}

const ModalSourceLabels: React.FC<Props> = ({ opened, onClose, onSubmit }) => {
  const allLabels = useLiveQuery(async () => await db.labels.toArray(), [])

  const formatedLabels = useMemo(() => {
    return (
      allLabels
        ?.filter(
          (label) => label.custom && label.numbers && label.numbers.length > 0,
        )
        .map((label: Label) => ({
          label: `${label.label} (${label.numbers?.length || 0})`,
          value: label.id.toString(),
        })) || []
    )
  }, [allLabels])

  const form = useForm({
    initialValues: {
      selectedLabels: [] as string[],
    },
    validate: {
      selectedLabels: (value) =>
        value.length === 0 ? 'Please select at least one label.' : null,
    },
  })

  const handleSubmit = () => {
    if (form.validate().hasErrors) return

    const selectedLabelObjects =
      allLabels?.filter((label) =>
        form.values.selectedLabels.includes(label.id.toString()),
      ) || []

    const finalNumbers = _.chain(selectedLabelObjects)
      .flatMap((label) => label.numbers || [])
      .uniq()
      .map((num) => ({ number: num, name: 'From Label', source: 'Label' }))
      .value()

    onSubmit(finalNumbers)
    form.reset()
    onClose()
  }

  return (
    <>
      <Modal opened={opened} onClose={onClose} withCloseButton w={500}>
        <Stack>
          <Center>
            <Title order={4}>Add Numbers from Labels</Title>
          </Center>
          <MultiSelect
            label="Select Labels"
            placeholder="Click to select labels"
            data={formatedLabels}
            {...form.getInputProps('selectedLabels')}
            searchable
            clearable
          />
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>Add Numbers</Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}

export default ModalSourceLabels
