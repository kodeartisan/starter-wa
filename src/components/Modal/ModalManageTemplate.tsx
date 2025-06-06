import Modal from '@/components/Modal/Modal'
import TableTemplate from '@/components/Table/TableTemplate'
import { Center, Stack, Title } from '@mantine/core'
import React from 'react'

interface Props {
  opened: boolean
  onClose: () => void
}

const ModalManageTemplate: React.FC<Props> = ({ opened, onClose }) => {
  return (
    <Modal opened={opened} onClose={onClose} w={850} withCloseButton>
      <Stack>
        <Center>
          <Title order={3}>Manage Templates</Title>
        </Center>
        <TableTemplate />
      </Stack>
    </Modal>
  )
}

export default ModalManageTemplate
