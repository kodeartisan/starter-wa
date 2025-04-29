import { Switch, Text, Tooltip } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  form: UseFormReturnType<any>
}

const InputTyping: React.FC<Props> = ({ form }: Props) => {
  return (
    <Tooltip
      label='Show "Typing..." status on the recipient to mimic messaging process'
      refProp="rootRef"
      position="top-start"
    >
      <Switch
        label={<Text fw={500}>Typing effect</Text>}
        {...form.getInputProps('isTyping', { type: 'checkbox' })}
      />
    </Tooltip>
  )
}

export default InputTyping
