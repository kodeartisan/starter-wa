import LayoutPage from '@/components/Layout/LayoutPage'
import { Setting } from '@/constants'
import useLicense from '@/hooks/useLicense'
import { storage } from '@/libs/storage'
import { useAppStore } from '@/stores/app'
import { showModalActivation, showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import { Button, Group, Table, Text } from '@mantine/core'
import React from 'react'
import { When } from 'react-if'
import packageJson from '../../../../package.json'

const PageProfile: React.FC = () => {
  const license = useLicense()
  const { profile } = useAppStore()

  const handleDeactivate = async () => {
    if (confirm('Are you sure you want to deactivate?')) {
      await license.deactivate()
    }
  }

  const handleUpgrade = () => {
    showModalUpgrade()
  }

  const handleActivate = () => {
    showModalActivation()
  }

  return (
    <LayoutPage>
      <Group justify="end">
        <When condition={license.isFree()}>
          <Button
            onClick={handleUpgrade}
            color="blue"
            size="xs"
            leftSection={<Icon icon="tabler:crown" fontSize={22} />}
          >
            Upgrade
          </Button>
        </When>
        <When condition={license.isFree()}>
          <Button
            onClick={handleActivate}
            color="green"
            size="xs"
            leftSection={<Icon icon="tabler:key" fontSize={22} />}
          >
            Activate
          </Button>
        </When>
        <When condition={license.isPro()}>
          <Button
            onClick={handleDeactivate}
            color="red"
            size="xs"
            leftSection={<Icon icon="tabler:key" fontSize={22} />}
          >
            Deactivate
          </Button>
        </When>
      </Group>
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
          <Table.Tr>
            <Table.Td>
              <Text fw={500}>Status</Text>
            </Table.Td>
            <Table.Td>
              <Text fw={500}>{license.isFree() ? 'Free' : 'Pro'}</Text>
            </Table.Td>
          </Table.Tr>
        </Table.Tbody>
      </Table>
    </LayoutPage>
  )
}

export default PageProfile
