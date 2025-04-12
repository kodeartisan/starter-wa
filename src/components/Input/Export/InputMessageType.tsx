import { MessageType } from '@/constants'
import { Select } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  form: UseFormReturnType<any>
}

const InputMessageType: React.FC<Props> = ({ form }: Props) => {
  return (
    <Select
      label="Message type"
      {...form.getInputProps('messageType')}
      data={[
        {
          label: 'All',
          value: MessageType.ALL,
        },
        {
          label: 'Have unread messages',
          value: MessageType.HAVE_UNREAD_MESSAGES,
        },
        {
          label: 'No unread messages',
          value: MessageType.NO_UNREAD_MESSAGES,
        },
      ]}
    />
  )
}

export default InputMessageType
