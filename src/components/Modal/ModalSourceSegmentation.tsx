import Modal from '@/components/Modal/Modal'
import db, { type BroadcastSegmentation } from '@/libs/db'
import { Button, Center, Group, MultiSelect, Stack, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useLiveQuery } from 'dexie-react-hooks'
import _ from 'lodash'
import React, { useMemo } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  type: 'contact' | 'group'
  onSubmit: (numbers: any[]) => void
}

const ModalSourceSegmentation: React.FC<Props> = ({
  opened,
  onClose,
  type,
  onSubmit,
}: Props) => {
  const form = useForm({
    initialValues: {
      segmentationsIndex: [],
    },
  })
  const segmentations = useLiveQuery(
    async () => await db.broadcastSegmentations.toArray(),
  )
  const labelValueSegmentations = useMemo(() => {
    return segmentations
      ?.filter((segmentation) => segmentation.type === type)
      .map((segmentation: BroadcastSegmentation, index) => ({
        label: segmentation.name,
        value: index.toString(),
      }))
  }, [segmentations])

  const getNumbers = () => {
    return _.chain(form.values.segmentationsIndex)
      .map((index: number) => segmentations[index])
      .map('numbers')
      .flatten()
      .value()
  }

  const handleSubmit = () => {
    onClose()
    onSubmit(getNumbers())
    form.reset()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>Segmentation</Title>
          </Center>
          <MultiSelect
            placeholder="Please select"
            searchable
            clearable
            //@ts-ignore
            data={labelValueSegmentations}
            {...form.getInputProps('segmentationsIndex')}
          />
        </Stack>
        <Group align="end" justify="end">
          <Button
            onClick={handleSubmit}
            disabled={!form.values.segmentationsIndex.length}
          >
            Submit
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalSourceSegmentation
