// src/components/Pages/Settings/SettingsListItem.tsx
import { Icon } from '@iconify/react'
import { Group, rem, Text, ThemeIcon, UnstyledButton } from '@mantine/core'
import React from 'react'

// This component was implicitly part of PageSettings.tsx and is now used by the new card components.
const SettingsListItem = ({
  icon,
  label,
  description,
  onClick,
  disabled = false,
  isDanger = false,
}: {
  icon: string
  label: string
  description: string
  onClick: () => void
  disabled?: boolean
  isDanger?: boolean
}) => {
  return (
    <UnstyledButton
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'block',
        width: '100%',
        padding: 'var(--mantine-spacing-md)',
        borderRadius: 'var(--mantine-radius-md)',
        color: 'var(--mantine-color-text)',
        opacity: disabled ? 0.5 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
      className="mantine-focusable"
    >
      <Group wrap="nowrap" align="center">
        <ThemeIcon
          variant="light"
          size={rem(42)}
          radius="md"
          color={isDanger ? 'red' : disabled ? 'gray' : 'teal'}
        >
          <Icon icon={icon} fontSize={rem(24)} />
        </ThemeIcon>
        <div>
          <Text fw={500}>{label}</Text>
          <Text size="sm" c="dimmed">
            {description}
          </Text>
        </div>
      </Group>
    </UnstyledButton>
  )
}

export default SettingsListItem
