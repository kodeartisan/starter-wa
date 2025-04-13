import { Switch } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  form: UseFormReturnType<any>
}

const InputOnlyMyContact: React.FC<Props> = ({ form }: Props) => {
  return (
    <Switch
      label="Only my contacts"
      {...form.getInputProps('onlyMyContact', {
        type: 'checkbox',
      })}
    />
  )
}

export default InputOnlyMyContact
