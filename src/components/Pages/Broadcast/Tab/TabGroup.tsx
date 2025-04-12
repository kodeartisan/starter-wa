import InputGroup from '@/components/Input/Group/InputGroup'
import InputSendLater from '@/components/Input/InputSendLater'
import InputTyping from '@/components/Input/InputTyping'
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import { BroadcastFile, Message, Status } from '@/constants'
import useBroadcast from '@/hooks/useBroadcast'
import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import db from '@/libs/db'
import { useAppStore } from '@/stores/app'
import { formHasErrors, resetForms, showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  Box,
  Button,
  Group,
  Loader,
  MultiSelect,
  Stack,
  Text,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import { addMinutes } from 'date-fns'
import _ from 'lodash'
import React, { useEffect, useMemo, useState } from 'react'
import { When } from 'react-if'

const defaultValues = {
  name: '',
  numbers: [],
  isTyping: false,
  scheduler: {
    enabled: false,
    scheduledAt: addMinutes(new Date(), 2),
  },
}

const TabGroup: React.FC = () => {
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
      isTyping: (value) => {
        if (value && license.isFree()) {
          form.setFieldValue('isTyping', false)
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
    validateInputOnChange: ['numbers', 'scheduler.enabled', 'isTyping'],
  })
  const {
    form: inputMessageForm,
    getMessage,
    insertBroadcastFile,
  } = useInputMessage()

  const insertBroadcast = async () => {
    const { type } = inputMessageForm.values
    const { numbers, isTyping, scheduler } = form.values
    const broadcastId = await db.broadcasts.add({
      type,
      message: getMessage(),
      isTyping,
      isScheduler: scheduler.enabled,
      status: scheduler.enabled ? Status.SCHEDULER : Status.PENDING,
    })
    const mappedContacts = numbers.map((number) => ({
      broadcastId,
      number,
      name: groups.filter((group: any) => group.id === number)[0].name,
      status: scheduler.enabled ? Status.SCHEDULER : Status.PENDING,
      scheduledAt: scheduler.enabled ? scheduler.scheduledAt : null,
      sendAt: null,
    }))
    await db.broadcastContacts.bulkAdd(mappedContacts)
    if (
      [Message.MEDIA, Message.IMAGE, Message.VIDEO, Message.FILE].includes(type)
    ) {
      await insertBroadcastFile(broadcastId, BroadcastFile.BROADCAST)
    }
  }

  const sendBroadcast = async () => {
    if (formHasErrors(form, inputMessageForm)) return
    await insertBroadcast()
    resetForms(form, inputMessageForm)
    await broadcast.init()
  }

  return (
    <>
      <Stack>
        <InputGroup form={form} showSegmentation />
        <InputMessage form={inputMessageForm} />
        <InputTyping form={form} />
        <InputSendLater form={form} />
        <Group align="end" justify="end">
          <Button
            leftSection={<Icon icon="tabler:send" fontSize={24} />}
            size="md"
            onClick={sendBroadcast}
          >
            Send
          </Button>
        </Group>
      </Stack>
    </>
  )
}

export default TabGroup
