import { AccountType } from '@/constants'
import { Select } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  form: UseFormReturnType<any>
}

const InputAccountType: React.FC<Props> = ({ form }: Props) => {
  return (
    <Select
      label="Account type"
      {...form.getInputProps('accountType')}
      data={[
        {
          label: 'All',
          value: AccountType.ALL,
        },
        {
          label: 'Personal',
          value: AccountType.PERSONAL,
        },
        {
          label: 'Business',
          value: AccountType.BUSINESS,
        },
      ]}
    />
  )
}

export default InputAccountType
