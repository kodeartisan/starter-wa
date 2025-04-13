import { Icon } from '@iconify/react'
import { Alert as BaseAlert, Text } from '@mantine/core'
import React from 'react'

interface Props {
  description: string
}

const Alert: React.FC<Props> = ({ description }: Props) => {
  return (
    <BaseAlert
      variant="filled"
      color="orange"
      radius={0}
      p={6}
      icon={<Icon icon={'tabler:alert-triangle'} fontSize={22} />}
    >
      <Text size="sm" fw={500}>
        {description}
      </Text>
    </BaseAlert>
  )
}

export default Alert
