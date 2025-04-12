import { Alert as BaseAlert } from '@mantine/core'
import React from 'react'

interface Props {
  description: string
}

const Alert: React.FC<Props> = ({ description }: Props) => {
  return (
    <BaseAlert color="orange" p={6}>
      {description}
    </BaseAlert>
  )
}

export default Alert
