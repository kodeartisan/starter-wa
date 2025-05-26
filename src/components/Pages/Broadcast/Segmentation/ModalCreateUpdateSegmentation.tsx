import InputGroup from '@/components/Input/Group/InputGroup'
import Modal from '@/components/Modal/Modal'
import db, { type BroadcastSegmentation } from '@/libs/db'
import {
  Button,
  Center,
  Group,
  Radio,
  Stack,
  TagsInput,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useForm, yupResolver } from '@mantine/form'
import _ from 'lodash'
import React, { useEffect } from 'react'
import { When } from 'react-if'
import * as yup from 'yup'

interface Props {
  opened: boolean
  onClose: () => void
  data?: BroadcastSegmentation | null
}

const schema = yup.object().shape({
  name: yup.string().min(1, 'Required'),
  numbers: yup.array().min(1, 'Required'),
})

const ModalCreateUpdateSegmentation: React.FC<Props> = ({
  opened,
  onClose,
  data = null,
}: Props) => {
  const form = useForm({
    initialValues: {
      name: '',
      type: 'contact',
      numbers: [],
    },
    validate: yupResolver(schema),
  })

  useEffect(() => {
    if (data) {
      form.setValues(data)
    }
  }, [data])

  const handleInsert = async () => {
    const { name, type, numbers } = form.values
    await db.broadcastSegmentations.add({
      name,
      type,
      numbers,
    })
  }

  const handleUpdate = async () => {
    const { id, ...rest } = form.values
    await db.broadcastSegmentations.update(id, rest)
  }

  const handleSubmit = async () => {
    if (form.validate().hasErrors) return
    data ? await handleUpdate() : await handleInsert()
    form.reset()
    onClose()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={750} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>{data ? 'Edit' : 'Create'} Segmentation</Title>
          </Center>
          <Radio.Group label="Type" {...form.getInputProps('type')}>
            <Group>
              <Radio value="contact" label="Contact" />
              <Radio value="group" label="Group" />
            </Group>
          </Radio.Group>
          <TextInput label="Name" required {...form.getInputProps('name')} />
          <When condition={form.values.type === 'contact'}>
            <TagsInput
              label={<Text fw={500}>Numbers</Text>}
              placeholder="Number with country code, Press Enter to submit"
              {...form.getInputProps('numbers')}
              clearable
            />
          </When>
          <When condition={form.values.type === 'group'}>
            <InputGroup form={form} />
          </When>
        </Stack>
        <Group align="end" justify="end">
          <Button onClick={handleSubmit}>Submit</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalCreateUpdateSegmentation
