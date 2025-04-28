import useLicense from '@/hooks/useLicense'
import { showModalUpgrade } from '@/utils/util'
import { Switch, Text, Tooltip } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  form: UseFormReturnType<any>
}

const InputTyping: React.FC<Props> = ({ form }: Props) => {
  const license = useLicense()
  return (
    <Tooltip
      label='Show "Typing..." status on the recipient to mimic messaging process'
      refProp="rootRef"
      position="top-start"
    >
      <Switch
        label={<Text fw={500}>Typing effect</Text>}
        onChange={(event) => {
          if (license.isFree() && event.currentTarget.checked) {
            form.setFieldValue('isTyping', false)
            showModalUpgrade()
            return
          }
          form.setFieldValue('isTyping', event.currentTarget.checked)
        }}
      />
    </Tooltip>
  )
}

export default InputTyping
