import Modal from '@/components/Modal/Modal'
import useLicense from '@/hooks/useLicense'
import { getStoreId } from '@/utils/util'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { useForm, yupResolver } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import React, { useState } from 'react'
import * as yup from 'yup'

interface Props {
  opened: boolean
  onClose: () => void
}

const defaultValues = {
  license: '',
}

const schema = yup.object().shape({
  license: yup.string().required('Required'),
})

const ModalActivation: React.FC<Props> = ({ opened, onClose }: Props) => {
  const license = useLicense()
  const form = useForm({
    initialValues: defaultValues,
    validate: yupResolver(schema),
  })
  const [loading, setLoading] = useState<boolean>(false)

  const handleSubmit = async () => {
    if (form.validate().hasErrors) {
      return
    }
    try {
      setLoading(true)
      const response = await license.activate(form.values.license)
      if (response.data.error) {
        form.setFieldError('license', response.data.error.replace('_', ' '))
        setLoading(false)
        return
      }
      if (response.data.meta.store_id.toString() !== getStoreId()) {
        form.setFieldError('license', 'License not found')
        setLoading(false)
        return
      }
      notifications.show({
        title: 'Successfully activated 🎉',
        message: '',
      })
      onClose()
    } finally {
      setLoading(false)
    }
    form.reset()
    onClose()
  }

  const handleOnClose = () => {
    form.reset()
    onClose()
  }

  return (
    <Modal opened={opened} onClose={handleOnClose} w={650} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>Activation</Title>
          </Center>
          <TextInput
            label="License key"
            required
            {...form.getInputProps('license')}
          />
        </Stack>
        <Group align="end" justify="end">
          <Button loading={loading} disabled={loading} onClick={handleSubmit}>
            Submit
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalActivation
