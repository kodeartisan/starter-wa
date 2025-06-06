import ModalSourceSegmentation from '@/components/Modal/ModalSourceSegmentation'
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
  showSegmentation?: boolean
}

const InputGroup: React.FC<Props> = ({
  form,
  showSegmentation = false,
}: Props) => {
  const { groups } = useAppStore()
  const [isLoading, loading] = useDisclosure(true)
  const [keyValueGroups, setKeyValueGroups] = useState<any[]>()
  const [showModalSegmentation, modalSegmentation] = useDisclosure(false)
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
            {/* <When condition={showSegmentation}>
              <Group mb={6}>
                <Tooltip label="Input from segmentation" position="top">
                  <Button
                    size={'compact-sm'}
                    variant="outline"
                    onClick={modalSegmentation.toggle}
                  >
                    <Icon icon={'tabler:filter'} fontSize={24} />
                  </Button>
                </Tooltip>
              </Group>
            </When> */}
          </Group>
        }
        data={keyValueGroups}
        {...form.getInputProps('numbers')}
        searchable
        clearable
      />
      <ModalSourceSegmentation
        opened={showModalSegmentation}
        onClose={modalSegmentation.close}
        type="group"
        onSubmit={handleAddNumbers}
      />
    </>
  )
}

export default InputGroup
