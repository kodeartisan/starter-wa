import Modal from '@/components/Modal/Modal'
import { useAppStore } from '@/stores/app'
import { Button, Center, Group, MultiSelect, Stack, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React, { useMemo } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (numbers: any[]) => void
}

const ModalSourceGroup: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
}: Props) => {
  const { groups } = useAppStore()
  const form = useForm({
    initialValues: {
      numbers: [],
    },
  })

  const formattedGroups = useMemo(() => {
    return groups.map((group, index) => ({
      label: `${group?.name} (${group?.participants?.length})`,
      value: group.id,
    }))
  }, [groups])

  const handleSubmit = () => {
    const results = _.chain(groups)
      .filter(({ id }) => _.includes(form.values.numbers, id))
      .flatMap(({ name, participants }) =>
        _.map(participants, (participant) => ({
          ...participant,
          group: name,
        })),
      )
      .uniqBy('number')
      .value()

    onClose()
    onSubmit(results)
    form.reset()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>Groups</Title>
          </Center>
          <MultiSelect
            placeholder="Select groups"
            searchable
            clearable
            data={formattedGroups}
            {...form.getInputProps('numbers')}
          />
        </Stack>
        <Group align="end" justify="end">
          <Button onClick={handleSubmit} disabled={!form.values.numbers.length}>
            Submit
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalSourceGroup
