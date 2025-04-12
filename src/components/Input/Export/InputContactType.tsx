import { ContactType } from '@/constants'
import { Select } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  form: UseFormReturnType<any>
}

const InputContactType: React.FC<Props> = ({ form }: Props) => {
  return (
    <Select
      label="Contact type"
      {...form.getInputProps('contactType')}
      data={[
        {
          label: 'All',
          value: ContactType.ALL,
        },
        {
          label: 'Saved contacts',
          value: ContactType.SAVED_CONTACTS,
        },
        {
          label: 'Unsaved contacts',
          value: ContactType.UNSAVED_CONTACTS,
        },
      ]}
    />
  )
}

export default InputContactType
