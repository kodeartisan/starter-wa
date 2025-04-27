import useLicense from '@/hooks/useLicense'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Card,
  Center,
  Group,
  ScrollArea,
  Table,
  Tooltip,
} from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import _ from 'lodash'
import React from 'react'
import ModalSourceSegmentation from '../../Modal/ModalSourceSegmentation'
import ModalSourceGroup from './ModalSourceGroup'

interface Props {
  form: UseFormReturnType<any>
  showSegmentation?: boolean
}

const InputMemberGroup: React.FC<Props> = ({
  form,
  showSegmentation = true,
}: Props) => {
  const license = useLicense()
  const [showModalSegmentation, modalSegmentation] = useDisclosure(false)
  const [showModalGroup, modalGroup] = useDisclosure(false)

  const handleAddNumbers = (newNumbers: number[]) => {
    const numbers = _.uniqBy([...form.values.numbers, ...newNumbers], 'number')
    if (license.isFree() && numbers.length > 5) {
      form.setFieldValue('numbers', _.take(numbers, 5))
      showModalUpgrade()
      return
    }
    form.setFieldValue('numbers', numbers)
  }

  const handleDelete = (index: number) => {
    form.removeListItem('numbers', index)
  }

  const handleClearAll = () => {
    form.setFieldValue('numbers', [])
  }

  const renderTable = () => {
    return (
      <Card withBorder shadow="0" p="0">
        <ScrollArea h={185}>
          <Table striped>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{`Number (${form.values.numbers.length})`}</Table.Th>
                <Table.Th>Name</Table.Th>
                <Table.Th>Group</Table.Th>
                <Table.Th w={98}>
                  <Group gap={4}>
                    <Tooltip label="Clear All" position="top">
                      <Button
                        size={'compact-xs'}
                        variant="outline"
                        color="red"
                        onClick={handleClearAll}
                        disabled={_.isEmpty(form.values.numbers)}
                      >
                        <Icon icon={'tabler:x'} fontSize={20} />
                      </Button>
                    </Tooltip>
                    <Tooltip label="Add Numbers" position="top">
                      <Button
                        size={'compact-xs'}
                        variant="outline"
                        onClick={() => modalGroup.toggle()}
                      >
                        <Icon icon={'tabler:plus'} fontSize={20} />
                      </Button>
                    </Tooltip>
                  </Group>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {form.values?.numbers?.map(
                (
                  { savedName, publicName, number, group }: any,
                  index: number,
                ) => (
                  <Table.Tr key={number}>
                    <Table.Td>{number}</Table.Td>
                    <Table.Td>
                      {savedName === '-' ? publicName : savedName}
                    </Table.Td>
                    <Table.Td>{group}</Table.Td>
                    <Table.Td>
                      <Center>
                        <ActionIcon
                          variant="transparent"
                          color="red"
                          onClick={() => handleDelete(index)}
                        >
                          <Icon icon="tabler:trash" fontSize={18} />
                        </ActionIcon>
                      </Center>
                    </Table.Td>
                  </Table.Tr>
                ),
              )}
            </Table.Tbody>
          </Table>
        </ScrollArea>
      </Card>
    )
  }

  return (
    <>
      {renderTable()}
      <ModalSourceSegmentation
        opened={showModalSegmentation}
        onClose={modalSegmentation.close}
        onSubmit={handleAddNumbers}
      />
      <ModalSourceGroup
        opened={showModalGroup}
        onClose={modalGroup.close}
        onSubmit={handleAddNumbers}
      />
    </>
  )
}

export default InputMemberGroup
