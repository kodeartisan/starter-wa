import { Icon } from '@iconify/react'
import { Button, Group } from '@mantine/core'
import React from 'react'
import { When } from 'react-if'

interface Props {
  onSend: () => void
}

const ButtonSend: React.FC<Props> = ({ onSend }: Props) => {
  return (
    <Group align="end" justify="end">
      <Button
        leftSection={<Icon icon="tabler:send" fontSize={24} />}
        size="md"
        onClick={onSend}
      >
        Send
      </Button>
    </Group>
  )
}

export default ButtonSend
