import Modal from '@/components/Modal/Modal'
import useLicense from '@/hooks/useLicense'
import { getStoreId } from '@/utils/util'
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React, { useState } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
}

const defaultValues = {
  license: '',
}

const ModalActivation: React.FC<Props> = ({ opened, onClose }: Props) => {
  const license = useLicense()
  const form = useForm({
    initialValues: defaultValues,
    validate: {
      license: (value) => (_.isEmpty(value) ? 'Required' : null),
    },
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
        form.setFieldError('license', 'License is not from our store!')
        setLoading(false)
        return
      }
      alert('Successfully activated 🎉')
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
