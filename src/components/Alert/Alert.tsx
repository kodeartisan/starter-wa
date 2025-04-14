import { Icon } from '@iconify/react'
import { Alert as BaseAlert, Text } from '@mantine/core'
import React from 'react'

interface Props {
  children: React.ReactNode
}

const Alert: React.FC<Props> = ({ children }: Props) => {
  return (
    <BaseAlert
      variant="filled"
      color="orange"
      radius={0}
      p={6}
      icon={<Icon icon={'tabler:alert-triangle'} fontSize={22} />}
    >
      {children}
    </BaseAlert>
  )
}

export default Alert
