// src/components/Input/InputTyping.tsx
import useLicense from '@/hooks/useLicense' // ++ MODIFIED: Imported useLicense
import { Badge, Group, Switch, Text, Tooltip } from '@mantine/core' // ++ MODIFIED: Imported Badge and Group
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'
import { When } from 'react-if' // ++ MODIFIED: Imported When

interface Props {
  form: UseFormReturnType<any>
}

const InputTyping: React.FC<Props> = ({ form }: Props) => {
  const license = useLicense() // ++ ADDED: Initialize license hook
  return (
    <Tooltip
      label='Show "Typing..." status on the recipient to mimic messaging process'
      refProp="rootRef"
      position="top-start"
    >
      <Switch
        label={
          // ++ MODIFIED: The label is now a Group to include the PRO badge.
          <Group gap="xs">
            <Text fw={500}>Typing effect</Text>
            <When condition={license.isFree()}>
              <Badge size="sm" variant="light" color="teal">
                PRO
              </Badge>
            </When>
          </Group>
        }
        {...form.getInputProps('isTyping', { type: 'checkbox' })}
      />
    </Tooltip>
  )
}

export default InputTyping
