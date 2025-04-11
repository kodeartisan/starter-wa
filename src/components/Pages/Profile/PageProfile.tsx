import LayoutPage from '@/components/Layout/LayoutPage'
import { useAppStore } from '@/stores/app'
import { Accordion, Table, Text } from '@mantine/core'
import React from 'react'
import packageJson from '../../../../package.json'

const PageProfile: React.FC = () => {
  const { profile } = useAppStore()
  return (
    <LayoutPage>
      <Table>
        <Table.Tbody>
          <Table.Tr>
            <Table.Td>
              <Text fw={500}>Name</Text>
            </Table.Td>
            <Table.Td>
              <Text fw={500}>{profile?.name}</Text>
            </Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Td>
              <Text fw={500}>Number</Text>
            </Table.Td>
            <Table.Td>
              <Text fw={500}>{profile?.number}</Text>
            </Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Td>
              <Text fw={500}>Country</Text>
            </Table.Td>
            <Table.Td>
              <Text fw={500}>{profile?.country}</Text>
            </Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Td>
              <Text fw={500}>Account type</Text>
            </Table.Td>
            <Table.Td>
              <Text fw={500}>{profile?.type}</Text>
            </Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Td>
              <Text fw={500}>App version</Text>
            </Table.Td>
            <Table.Td>
              <Text fw={500}>{packageJson.version}</Text>
            </Table.Td>
          </Table.Tr>
        </Table.Tbody>
      </Table>
    </LayoutPage>
  )
}

export default PageProfile
