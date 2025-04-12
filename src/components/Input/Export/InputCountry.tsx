import { ContactType } from '@/constants'
import country from '@/utils/country'
import { Select } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  form: UseFormReturnType<any>
}

const InputCountry: React.FC<Props> = ({ form }: Props) => {
  const countries = Object.entries(country.countries).map(([key, country]) => ({
    label: country.label,
    value: key,
  }))
  return (
    <Select
      label="Country"
      searchable
      clearable
      {...form.getInputProps('country')}
      data={countries}
    />
  )
}

export default InputCountry
