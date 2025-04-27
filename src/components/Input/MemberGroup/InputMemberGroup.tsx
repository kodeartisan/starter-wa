import useLicense from '@/hooks/useLicense'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Card,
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
    form.setFieldValue('numbers', numbers)
  }

  const handleDelete = (index: number) => {
    form.removeListItem('numbers', index)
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
                <Table.Th w={50}>
                  <Tooltip label="Add Numbers" position="top">
                    <Button
                      size={'compact-xs'}
                      variant="outline"
                      onClick={() => modalGroup.toggle()}
                    >
                      <Icon icon={'tabler:plus'} fontSize={20} />
                    </Button>
                  </Tooltip>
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
                      <ActionIcon
                        variant="transparent"
                        color="red"
                        onClick={() => handleDelete(index)}
                      >
                        <Icon icon="tabler:trash" fontSize={18} />
                      </ActionIcon>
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
