import { Icon } from '@iconify/react'
import { Button, Group } from '@mantine/core'
import React from 'react'

interface Props {
  onSubmit: () => void
}

const ButtonExport: React.FC<Props> = ({ onSubmit }: Props) => {
  return (
    <Group align="end" justify="end" mt={'xl'}>
      <Button
        leftSection={<Icon icon="tabler:download" fontSize={24} />}
        size="md"
        onClick={onSubmit}
      >
        Export
      </Button>
    </Group>
  )
}

export default ButtonExport
