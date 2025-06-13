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

  // MODIFICATION: The function is now async to query the contacts table.
  const handleSubmit = async () => {
    if (form.validate().hasErrors) return

    const selectedLabelObjects =
      allLabels?.filter((label) =>
        form.values.selectedLabels.includes(label.id.toString()),
      ) || []

    // Get a unique list of numbers from the selected labels
    const uniqueNumbers = _.chain(selectedLabelObjects)
      .flatMap((label) => label.numbers || [])
      .uniq()
      .value()

    if (uniqueNumbers.length === 0) {
      onSubmit([])
    } else {
      // Fetch the corresponding contacts from the database

      const correspondingContacts = await db.contacts
        .where('number')
        .anyOf(uniqueNumbers)
        .toArray()

      // Create a Map for quick lookups (number -> name)
      const contactNameMap = new Map(
        correspondingContacts.map((contact) => [contact.number, contact.name]),
      )

      // MODIFICATION: Map over the numbers, find the real name for each number,
      // and provide a fallback if the name is not found.
      const finalRecipients = uniqueNumbers.map((num) => ({
        number: num,
        name: contactNameMap.get(num) || num, // Use the real name, or the number as a fallback
        source: 'Label',
      }))

      onSubmit(finalRecipients)
    }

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
