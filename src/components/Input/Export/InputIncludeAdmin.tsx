import { AccountType } from '@/constants'
import { Select, Switch } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  form: UseFormReturnType<any>
}

const InputIncludeAdmin: React.FC<Props> = ({ form }: Props) => {
  return (
    <Switch
      label="Include admin"
      {...form.getInputProps('includeAdmin', {
        type: 'checkbox',
      })}
    />
  )
}

export default InputIncludeAdmin
