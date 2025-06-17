// src/components/Pages/Tools/PageTools.tsx
import ModalDirectChat from '@/components/Pages/DirectChat/ModalDirectChat'
import { Icon } from '@iconify/react'
import {
  Card,
  SimpleGrid,
  Stack,
  Text,
  Title,
  Tooltip, // ++ ADDED: Imported the Tooltip component.
  UnstyledButton,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import React from 'react'
import LayoutPage from '../../Layout/LayoutPage'
import ModalPrivacySettings from './Modal/ModalPrivacySettings'

/**
 * @description Defines a single tool item for the grid display.
 */
interface ToolItem {
  key: 'DIRECT_CHAT' | 'PRIVACY'
  title: string
  description: string
  icon: string
}

/**
 * @description Main component for the Tools page, which acts as a hub for various utilities.
 */
const PageTools: React.FC = () => {
  // State and handlers for the Direct Chat modal.
  const [directChatOpened, { open: openDirectChat, close: closeDirectChat }] =
    useDisclosure(false)

  // State and handlers for the new Privacy Settings modal.
  const [
    privacySettingsOpened,
    { open: openPrivacySettings, close: closePrivacySettings },
  ] = useDisclosure(false)

  // An array defining the tools to be displayed on the grid.
  const toolList: ToolItem[] = [
    {
      key: 'DIRECT_CHAT',
      title: 'Direct Chat',
      description: 'Start a chat without saving the number to your contacts.',
      icon: 'tabler:message-circle-plus',
    },
    {
      key: 'PRIVACY',
      title: 'Privacy',
      description: 'Blur messages, names, and photos for enhanced privacy.',
      icon: 'tabler:eye-off',
    },
  ]

  /**
   * @description Handles clicks on the tool cards in the grid.
   * @param key - The unique key of the clicked tool.
   */
  const handleToolClick = (key: ToolItem['key']) => {
    if (key === 'DIRECT_CHAT') {
      openDirectChat()
    } else if (key === 'PRIVACY') {
      openPrivacySettings()
    }
  }

  /**
   * @description Renders the grid of available tools.
   */
  const renderGrid = () => (
    <SimpleGrid cols={3} spacing="lg">
      {toolList.map((tool) => (
        // ++ MODIFIED: Wrapped the button/card with a Tooltip component.
        // The tooltip will show the tool's description on hover.
        <Tooltip
          key={tool.key}
          label={tool.description}
          position="top"
          withArrow
        >
          <UnstyledButton onClick={() => handleToolClick(tool.key)}>
            <Stack align="center" gap="sm">
              <Icon
                icon={tool.icon}
                fontSize={32}
                color="var(--mantine-color-teal-6)"
              />
              <Text fw={500}>{tool.title}</Text>
            </Stack>
          </UnstyledButton>
        </Tooltip>
      ))}
    </SimpleGrid>
  )

  return (
    <LayoutPage title="Tools" width={400}>
      <Stack p="md">{renderGrid()}</Stack>

      {/* The Direct Chat modal is rendered here and controlled by local state. */}
      <ModalDirectChat opened={directChatOpened} onClose={closeDirectChat} />

      {/* The Privacy Settings modal is rendered here. */}
      <ModalPrivacySettings
        opened={privacySettingsOpened}
        onClose={closePrivacySettings}
      />
    </LayoutPage>
  )
}

export default PageTools
