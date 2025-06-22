// src/components/Pages/Settings/SettingsListItem.tsx
import { Icon } from '@iconify/react'
import {
  Badge,
  Group,
  rem,
  Text,
  ThemeIcon,
  UnstyledButton,
} from '@mantine/core' // ++ MODIFIED: Imported Badge
import React from 'react'
import { When } from 'react-if' // ++ MODIFIED: Imported When

// ++ MODIFIED: The component's props interface now includes an optional 'isProFeature' boolean.
const SettingsListItem = ({
  icon,
  label,
  description,
  onClick,
  disabled = false,
  isDanger = false,
  isProFeature = false, // This is the new prop
}: {
  icon: string
  label: string
  description: string
  onClick: () => void
  disabled?: boolean
  isDanger?: boolean
  isProFeature?: boolean // This is the new prop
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
          {/* ++ MODIFIED: Wrapped label in a Group to accommodate the PRO badge. */}
          <Group gap="xs">
            <Text fw={500}>{label}</Text>
            <When condition={isProFeature}>
              <Badge size="xs" variant="light" color="teal">
                PRO
              </Badge>
            </When>
          </Group>
          <Text size="sm" c="dimmed">
            {description}
          </Text>
        </div>
      </Group>
    </UnstyledButton>
  )
}

export default SettingsListItem
