import LayoutPage from '@/components/Layout/LayoutPage'
import useDataQuery from '@/hooks/useDataQuery'
import useLicense from '@/hooks/useLicense'
import db, { type BroadcastSegmentation } from '@/libs/db'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Group,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import _ from 'lodash'
import { DataTable } from 'mantine-datatable'
import { useState } from 'react'
import ModalCreateUpdateSegmentation from './ModalCreateUpdateSegmentation'

const PageBroadcastSegmentation: React.FC = () => {
  const license = useLicense()
  const dataQuery = useDataQuery<BroadcastSegmentation>({
    table: db.broadcastSegmentations,
  })
  const [dataEdit, setDataEdit] = useState<BroadcastSegmentation | null>(null)
  const [showModalCreateUpdate, modalCreateUpdate] = useDisclosure(false)

  const handleEdit = (segmentation: BroadcastSegmentation) => {
    setDataEdit(segmentation)
    modalCreateUpdate.toggle()
  }

  const handleCreateUpdate = () => {
    if (license.isFree() && dataQuery.totalRecords) {
      showModalUpgrade()
      return
    }
    modalCreateUpdate.toggle()
  }

  return (
    <>
      <LayoutPage title="Broadcast - Segmentations">
        <Stack p={'md'} gap={0}>
          <Group justify="space-between">
            <TextInput
              placeholder={`Search by ${dataQuery.searchField}...`}
              size="sm"
              value={dataQuery.search}
              onChange={(e) => dataQuery.setSearch(e.currentTarget.value)} // Debounced search
            />
            <Button
              size="xs"
              leftSection={<Icon icon="tabler:plus" fontSize={20} />}
              onClick={handleCreateUpdate}
            >
              Add
            </Button>
          </Group>
          <DataTable
            records={dataQuery?.data}
            totalRecords={dataQuery?.totalRecords}
            recordsPerPage={dataQuery?.pageSize}
            page={dataQuery?.page}
            onPageChange={dataQuery?.setPage}
            columns={[
              { accessor: 'name', width: 200 },
              {
                accessor: 'type',
                width: 100,
                render: (record) => <Text>{record.type}</Text>,
              },
              {
                accessor: 'numbers',
                title: 'Numbers/Groups',
                render: (record) => (
                  <Text>
                    {_.truncate(record.numbers.join(', '), {
                      length: 40,
                      omission: '***',
                    })}
                  </Text>
                ),
              },
              {
                accessor: 'actions',
                title: '',
                textAlign: 'right',
                render: (record) => (
                  <Group gap={4} justify="right" wrap="nowrap">
                    <Tooltip label="Edit" position="top">
                      <ActionIcon
                        color="blue"
                        variant="subtle"
                        onClick={async () => handleEdit(record)}
                      >
                        <Icon icon="tabler:edit" fontSize={22} />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip label="Delete" position="top">
                      <ActionIcon
                        color="red"
                        variant="subtle"
                        onClick={async () => await dataQuery._delete(record.id)}
                      >
                        <Icon icon="tabler:trash" fontSize={22} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                ),
              },
            ]}
          />
        </Stack>
      </LayoutPage>
      <ModalCreateUpdateSegmentation
        opened={showModalCreateUpdate}
        onClose={() => {
          setDataEdit(null)
          modalCreateUpdate.toggle()
        }}
        data={dataEdit}
      />
    </>
  )
}

export default PageBroadcastSegmentation
