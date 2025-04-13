import { useAppStore } from '@/stores/app'
import { Group, Loader, MultiSelect, Select, Text } from '@mantine/core'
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
        label: `${group.name} (${group.participants.length})`,
        value: group.id,
      }))
      setKeyValueGroups(keyValueGroups)
    }
  }, [groups])

  return (
    <>
      <MultiSelect
        label={
          <Group gap={8}>
            <Text fw={500}>Select groups</Text>
            <When condition={isLoading}>
              <Loader size={12} />
            </When>
          </Group>
        }
        data={keyValueGroups}
        {...form.getInputProps('selectedGroups')}
        searchable
        clearable
      />
    </>
  )
}

export default InputGroup
