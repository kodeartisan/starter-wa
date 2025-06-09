import { useAppStore } from '@/stores/app'
import { Icon } from '@iconify/react'
import {
  Button,
  Group,
  Loader,
  MultiSelect,
  Text,
  Tooltip,
} from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import React, { useEffect, useState } from 'react'
import { When } from 'react-if'

interface Props {
  form: UseFormReturnType<any>
}

const InputGroup: React.FC<Props> = ({ form }: Props) => {
  const { groups } = useAppStore()
  const [isLoading, loading] = useDisclosure(true)
  const [keyValueGroups, setKeyValueGroups] = useState<any[]>()

  useEffect(() => {
    if (groups.length) {
      loading.toggle()
      const keyValueGroups = groups.map((group: any) => ({
        label: group.name,
        value: group.id,
      }))
      setKeyValueGroups(keyValueGroups)
    }
  }, [groups])

  const handleAddNumbers = (newNumbers: number[]) => {
    const currentValues = form.values.numbers
    form.setFieldValue('numbers', [
      ...new Set([...currentValues, ...newNumbers]),
    ])
  }

  return (
    <>
      <MultiSelect
        label={
          <Group justify="space-between" w={687}>
            <Group gap={8}>
              <Text fw={500}>
                Select groups
                {form.values.numbers.length
                  ? `(${form.values.numbers.length})`
                  : ''}
              </Text>
              <When condition={isLoading}>
                <Loader size={12} />
              </When>
            </Group>
          </Group>
        }
        data={keyValueGroups}
        {...form.getInputProps('numbers')}
        searchable
        clearable
      />
    </>
  )
}

export default InputGroup
