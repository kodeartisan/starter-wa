import InputContact from '@/components/Input/InputContact'
import InputSendLater from '@/components/Input/InputSendLater'
import InputTyping from '@/components/Input/InputTyping'
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import useBroadcast from '@/hooks/useBroadcast'
import useLicense from '@/hooks/useLicense'
import { formHasErrors, showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import { Button, Group, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { addMinutes, isFuture } from 'date-fns'
import _ from 'lodash'
import React, { useState } from 'react'

const defaultValues = {
  name: '',
  numbers: [],
  isTyping: false,
  scheduler: {
    enabled: false,
    scheduledAt: addMinutes(new Date(), 5),
  },
}

interface Props {
  opened: boolean
  onClose: () => void
  onSuccess: () => void
}

const ModalBroadcastContact: React.FC<Props> = ({
  opened,
  onClose,
  onSuccess,
}) => {
  const broadcastHook = useBroadcast()
  const license = useLicense()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm({
    initialValues: defaultValues,
    validate: {
      name: (value) => (value.trim() ? null : 'Broadcast name is required'),
      numbers: (value) => {
        if (_.isEmpty(value)) {
          return 'At least one number is required'
        }
        if (license.isFree() && value.length > 5) {
          showModalUpgrade()
          return 'Free plan allows up to 5 contacts.'
        }
        return null
      },
      scheduler: {
        enabled: (value) => {
          if (license.isFree() && value) {
            form.setFieldValue('scheduler.enabled', false) // Reset if free user tries to enable
            showModalUpgrade()
            return 'Scheduling is a Pro feature.'
          }
          return null
        },
        scheduledAt: (value, values) => {
          if (values.scheduler.enabled && !value) {
            return 'Scheduled date and time is required.'
          }
          if (values.scheduler.enabled && value && !isFuture(new Date(value))) {
            return 'Scheduled time must be in the future.'
          }
          return null
        },
      },
      isTyping: (value) => {
        if (license.isFree() && value) {
          form.setFieldValue('isTyping', false)
          showModalUpgrade()
          return 'Typing effect is a Pro feature.'
        }
        return null
      },
    },
    validateInputOnChange: [
      'numbers',
      'scheduler.enabled',
      'isTyping',
      'scheduler.scheduledAt',
    ],
  })

  const {
    form: inputMessageForm,
    getMessage,
    insertBroadcastFile,
  } = useInputMessage()

  const handleClose = () => {
    form.reset()
    inputMessageForm.reset()
    onClose()
  }

  const handleSendBroadcast = async () => {
    if (formHasErrors(form, inputMessageForm)) {
    }

    setIsSubmitting(true)

    try {
    } catch (error) {
      console.error('Failed to send broadcast:', error)
      alert(`Error creating broadcast: ${error.message || 'Unknown error'}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal opened={opened} onClose={handleClose} w={750} withCloseButton>
      <Stack>
        <TextInput
          label="Broadcast Name"
          placeholder="e.g., Weekly Newsletter"
          required
          {...form.getInputProps('name')}
        />
        <InputContact form={form} />
        <InputMessage form={inputMessageForm} />
        <InputTyping form={form} />
        <InputSendLater form={form} />
        <Group justify="flex-end" mt="lg">
          <Button
            leftSection={<Icon icon="tabler:send" fontSize={24} />}
            size="md"
            onClick={handleSendBroadcast}
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            {form.values.scheduler.enabled &&
            form.values.scheduler.scheduledAt &&
            isFuture(new Date(form.values.scheduler.scheduledAt))
              ? 'Schedule Broadcast'
              : 'Send Broadcast'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalBroadcastContact
