import ButtonSend from '@/components/Button/ButtonSend'
import InputSendLater from '@/components/Input/InputSendLater'
import InputTyping from '@/components/Input/InputTyping'
import InputMemberGroup from '@/components/Input/MemberGroup/InputMemberGroup'
import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import LayoutPage from '@/components/Layout/LayoutPage'
import { BroadcastFile, Message, Status } from '@/constants'
import useBroadcast from '@/hooks/useBroadcast'
import useLicense from '@/hooks/useLicense'
import db from '@/libs/db'
import { useAppStore } from '@/stores/app'
import { formHasErrors, resetForms, showModalUpgrade } from '@/utils/util'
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

const TabMemberGroup: React.FC = () => {
  const { groups } = useAppStore()
  const broadcast = useBroadcast()
  const license = useLicense()

  const form = useForm({
    initialValues: defaultValues,
    validate: {
      scheduler: {
        enabled: (value) => {
          if (license.isFree() && value) {
            form.setFieldValue('scheduler.enabled', false)
            showModalUpgrade()
          }
          return null
        },
      },
      isTyping: (value) => {
        if (license.isFree() && value) {
          form.setFieldValue('isTyping', false)
          showModalUpgrade()
        }
        return null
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
    return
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
      number: number.number,
      status: scheduler.enabled ? Status.SCHEDULER : Status.PENDING,
      scheduledAt: scheduler.enabled ? scheduler.scheduledAt : null,
      sendAt: null,
    }))
    await db.broadcastContacts.bulkAdd(mappedContacts)
    if ([Message.MEDIA].includes(type)) {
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
        <InputMemberGroup form={form} />
        <InputMessage form={inputMessageForm} />
        <InputTyping form={form} />
        <InputSendLater form={form} />
        <ButtonSend onSend={sendBroadcast} />
      </Stack>
    </>
  )
}

export default TabMemberGroup
