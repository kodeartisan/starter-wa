import InputGroup from '@/components/Input/Export/InputGroup'
import InputSendLater from '@/components/Input/InputSendLater'
import InputTyping from '@/components/Input/InputTyping'
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import useBroadcast from '@/hooks/useBroadcast'
import useLicense from '@/hooks/useLicense'
import { useAppStore } from '@/stores/app'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import { Button, Group, Stack } from '@mantine/core'
import { useForm } from '@mantine/form'
import { addMinutes } from 'date-fns'
import _ from 'lodash'
import React from 'react'

const defaultValues = {
  name: '',
  numbers: [],
  isTyping: false,
  scheduler: {
    enabled: false,
    scheduledAt: addMinutes(new Date(), 2),
  },
}

const ModalBroadcastGroup: React.FC = () => {
  const { groups } = useAppStore()
  const broadcast = useBroadcast()
  const license = useLicense()

  const form = useForm({
    initialValues: defaultValues,
    validate: {
      numbers: (value) => {
        if (_.isEmpty(value)) {
          return 'Required'
        }

        if (license.isFree() && value.length > 5) {
          form.setFieldValue('numbers', _.initial(value))
          showModalUpgrade()
        }

        return null
      },
      scheduler: {
        enabled: (value) => {
          if (value && license.isFree()) {
            form.setFieldValue('scheduler.enabled', false)
            showModalUpgrade()
          }

          return null
        },
      },
    },
    validateInputOnChange: ['numbers', 'scheduler.enabled'],
  })
  const {
    form: inputMessageForm,
    getMessage,
    insertBroadcastFile,
  } = useInputMessage()

  const handleSendBroadcast = () => {}

  return (
    <>
      <Stack>
        <InputGroup form={form} />
        <InputMessage form={inputMessageForm} />
        <InputTyping form={form} />
        <InputSendLater form={form} />
        <Group align="end" justify="end">
          <Button
            leftSection={<Icon icon="tabler:send" fontSize={24} />}
            size="md"
            onClick={handleSendBroadcast}
          >
            Send
          </Button>
        </Group>
      </Stack>
    </>
  )
}

export default ModalBroadcastGroup
