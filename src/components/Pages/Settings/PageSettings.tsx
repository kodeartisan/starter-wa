// src/components/Pages/Settings/PageSettings.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import { Media, Status } from '@/constants'
import db from '@/libs/db'
import { Icon } from '@iconify/react'
import {
  Alert,
  Card,
  Divider,
  Group,
  rem,
  Stack,
  Text,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
// ++ ADDED: Import useDisclosure hook to manage modal state.
import { useDisclosure } from '@mantine/hooks'
import React, { useState } from 'react'
// ++ ADDED: Import the ModalCustomField component from its location.
import ModalCustomField from '../MyContact/Modal/ModalCustomField'
import ModalAiSettings from './Modal/ModalAiSettings'
import ModalBackupRestore from './Modal/ModalBackupRestore'
import ModalExportSettings from './Modal/ModalExportSettings'
import ModalManageLabels from './Modal/ModalManageLabels'

// SettingsListItem component remains unchanged.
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

const PageSettings: React.FC = () => {
  // Modal state management
  const [aiSettingsOpened, { open: openAiSettings, close: closeAiSettings }] =
    useDisclosure(false)
  const [
    backupRestoreOpened,
    { open: openBackupRestore, close: closeBackupRestore },
  ] = useDisclosure(false)
  const [
    manageLabelsOpened,
    { open: openManageLabels, close: closeManageLabels },
  ] = useDisclosure(false)
  const [
    exportSettingsOpened,
    { open: openExportSettings, close: closeExportSettings },
  ] = useDisclosure(false)
  // ++ ADDED: State management for the new Custom Fields modal.
  const [
    manageCustomFieldsOpened,
    { open: openManageCustomFields, close: closeManageCustomFields },
  ] = useDisclosure(false)

  // State for loading indicators during cleaning actions remains unchanged.
  const [isCleaning, setIsCleaning] = useState(false)

  // All data cleaning handlers (handleClearBroadcastHistory, etc.) remain unchanged.
  const handleClearBroadcastHistory = async () => {
    if (
      !confirm(
        'Are you sure you want to clear all completed, failed, and cancelled broadcast history? This will not affect scheduled or running broadcasts. This action cannot be undone.',
      )
    )
      return
    setIsCleaning(true)
    try {
      await db.transaction(
        'rw',
        db.broadcasts,
        db.broadcastContacts,
        db.media,
        async () => {
          const finishedBroadcasts = await db.broadcasts
            .where('status')
            .anyOf(Status.SUCCESS, Status.FAILED, Status.CANCELLED)
            .toArray()

          if (finishedBroadcasts.length === 0) {
            alert('No broadcast history to clear.')
            return
          }

          const broadcastIds = finishedBroadcasts.map((b) => b.id)
          await db.broadcastContacts
            .where('broadcastId')
            .anyOf(broadcastIds)
            .delete()
          await db.media
            .where('parentId')
            .anyOf(broadcastIds)
            .and((media) => media.type === Media.BROADCAST)
            .delete()
          await db.broadcasts.bulkDelete(broadcastIds)
        },
      )
      alert('Broadcast history has been cleared successfully.')
    } catch (error) {
      console.error('Failed to clear broadcast history:', error)
      alert('An error occurred while clearing broadcast history.')
    } finally {
      setIsCleaning(false)
    }
  }

  const handleClearAllContacts = async () => {
    if (
      !confirm(
        'DANGER! Are you absolutely sure you want to delete ALL contacts and their associated data (notes, tasks, custom field values)? This is a major data-loss action and cannot be undone.',
      )
    )
      return
    setIsCleaning(true)
    try {
      await db.contacts.clear()
      await db.contactCustomFields.clear()
      await db.contactNotes.clear()
      await db.contactActivities.clear()
      await db.contactTasks.clear()

      const allLabels = await db.labels.toArray()
      for (const label of allLabels) {
        if (label.numbers && label.numbers.length > 0) {
          await db.labels.update(label.id, { numbers: [] })
        }
      }

      alert('All contacts and their related data have been cleared.')
    } catch (error) {
      console.error('Failed to clear all contacts:', error)
      alert('An error occurred while clearing contacts.')
    } finally {
      setIsCleaning(false)
    }
  }

  const handleClearChatbotRules = async () => {
    if (
      !confirm(
        'Are you sure you want to delete ALL chatbot rules? This action cannot be undone.',
      )
    )
      return
    setIsCleaning(true)
    try {
      await db.transaction('rw', db.chatbot, db.media, async () => {
        const rules = await db.chatbot.toArray()
        if (rules.length === 0) {
          alert('No chatbot rules to clear.')
          return
        }
        const ruleIds = rules.map((r) => r.id)
        await db.media
          .where('parentId')
          .anyOf(ruleIds)
          .and((media) => media.type === 'CHATBOT_REPLY')
          .delete()
        await db.chatbot.clear()
      })
      alert('All chatbot rules have been cleared.')
    } catch (error) {
      console.error('Failed to clear chatbot rules:', error)
      alert('An error occurred while clearing chatbot rules.')
    } finally {
      setIsCleaning(false)
    }
  }

  const handleClearQuickReplies = async () => {
    if (
      !confirm(
        'Are you sure you want to delete ALL quick reply templates? This action cannot be undone.',
      )
    )
      return
    setIsCleaning(true)
    try {
      await db.transaction('rw', db.quickReplies, db.media, async () => {
        const replies = await db.quickReplies.toArray()
        if (replies.length === 0) {
          alert('No quick replies to clear.')
          return
        }
        const replyIds = replies.map((r) => r.id)
        await db.media
          .where('parentId')
          .anyOf(replyIds)
          .and((media) => media.type === Media.QUICK_REPLY)
          .delete()
        await db.quickReplies.clear()
      })
      alert('All quick reply templates have been cleared.')
    } catch (error) {
      console.error('Failed to clear quick replies:', error)
      alert('An error occurred while clearing quick replies.')
    } finally {
      setIsCleaning(false)
    }
  }

  const handleClearStatusHistory = async () => {
    if (
      !confirm(
        'Are you sure you want to delete ALL status history (drafts, scheduled, and posted)? This action cannot be undone.',
      )
    )
      return
    setIsCleaning(true)
    try {
      await db.transaction('rw', db.userStatuses, db.media, async () => {
        const statuses = await db.userStatuses.toArray()
        if (statuses.length === 0) {
          alert('No status history to clear.')
          return
        }
        const statusIds = statuses.map((s) => s.id)
        await db.media
          .where('parentId')
          .anyOf(statusIds)
          .and((media) => media.type === Media.STATUS_CONTENT)
          .delete()
        await db.userStatuses.clear()
      })
      alert('All status history has been cleared.')
    } catch (error) {
      console.error('Failed to clear status history:', error)
      alert('An error occurred while clearing status history.')
    } finally {
      setIsCleaning(false)
    }
  }

  const settingCategories = [
    {
      category: 'Customization',
      description: 'Personalize the extension to fit your workflow.',
      items: [
        {
          label: 'Manage Labels',
          description: 'Create, edit, and organize contact labels.',
          icon: 'tabler:tags',
          onClick: openManageLabels,
        },
        // ++ START: ADDED - New settings item to open the Custom Fields modal.
        {
          label: 'Manage Custom Fields',
          description:
            'Create, edit, and manage custom data fields for your contacts.',
          icon: 'tabler:list-details',
          onClick: openManageCustomFields,
        },
        // ++ END: ADDED
      ],
    },
    {
      category: 'Integrations & AI',
      description: 'Connect with other services and enable AI features.',
      items: [
        {
          label: 'AI Settings',
          description: 'Configure your AI provider and API keys.',
          icon: 'tabler:robot',
          onClick: openAiSettings,
        },
      ],
    },
  ]

  return (
    <>
      <LayoutPage title="Settings" width={700}>
        <Stack p="md" gap="lg">
          {/* Render regular settings categories */}
          {settingCategories.map((category) => (
            <Card withBorder radius="md" key={category.category}>
              <Stack gap="xs">
                <Title order={4}>{category.category}</Title>
                <Text size="sm" c="dimmed">
                  {category.description}
                </Text>
                <Divider my="xs" />
                <Stack gap={0}>
                  {category.items.map((item) => (
                    <SettingsListItem
                      key={item.label}
                      icon={item.icon}
                      label={item.label}
                      description={item.description}
                      onClick={item.onClick}
                    />
                  ))}
                </Stack>
              </Stack>
            </Card>
          ))}

          {/* Data & Storage Card */}
          <Card withBorder radius="md">
            <Stack gap="xs">
              <Title order={4}>Data & Storage Management</Title>
              <Text size="sm" c="dimmed">
                Manage data backups, restores, and export configurations.
              </Text>
              <Divider my="xs" />
              <Stack gap={0}>
                <SettingsListItem
                  key="Export Settings"
                  icon="tabler:file-settings"
                  label="Export Settings"
                  description="Configure the columns for your data exports."
                  onClick={openExportSettings}
                />
                <SettingsListItem
                  key="Backup & Restore"
                  icon="tabler:database-export"
                  label="Backup & Restore Data"
                  description="Save all data to a file or restore from a backup."
                  onClick={openBackupRestore}
                />
              </Stack>
            </Stack>
          </Card>

          {/* Danger Zone Card */}
          <Card
            withBorder
            radius="md"
            mt="lg"
            styles={{ root: { borderColor: 'var(--mantine-color-red-6)' } }}
          >
            <Stack>
              <Group>
                <ThemeIcon variant="light" color="red" size={rem(32)}>
                  <Icon icon="tabler:alert-triangle" fontSize={rem(20)} />
                </ThemeIcon>
                <Title order={4} c="red.6">
                  Danger Zone
                </Title>
              </Group>
              <Text size="sm" c="dimmed">
                These actions are destructive and cannot be undone. Please
                proceed with caution.
              </Text>
              <Divider my="xs" />
              <Stack gap={0}>
                {/* Granular cleaning actions */}
                <SettingsListItem
                  key="Clear Broadcasts"
                  icon="tabler:broadcast-off"
                  label="Clear Broadcast History"
                  description="Delete all completed, failed, and cancelled broadcast records."
                  onClick={handleClearBroadcastHistory}
                  isDanger={true}
                  disabled={isCleaning}
                />
                <SettingsListItem
                  key="Clear Quick Replies"
                  icon="tabler:message-circle-off"
                  label="Clear Quick Replies"
                  description="Permanently delete all of your quick reply templates."
                  onClick={handleClearQuickReplies}
                  isDanger={true}
                  disabled={isCleaning}
                />
                <SettingsListItem
                  key="Clear Status History"
                  icon="tabler:history-off"
                  label="Clear Status History"
                  description="Delete all created statuses (drafts, scheduled, and posted)."
                  onClick={handleClearStatusHistory}
                  isDanger={true}
                  disabled={isCleaning}
                />
                <SettingsListItem
                  key="Clear Chatbots"
                  icon="tabler:robot-off"
                  label="Clear Chatbot Rules"
                  description="Delete all automated reply and chatbot configurations."
                  onClick={handleClearChatbotRules}
                  isDanger={true}
                  disabled={isCleaning}
                />
                <SettingsListItem
                  key="Clear Contacts"
                  icon="tabler:address-book-off"
                  label="Clear All Contacts"
                  description="Permanently delete all contacts and their related data."
                  onClick={handleClearAllContacts}
                  isDanger={true}
                  disabled={isCleaning}
                />
              </Stack>
            </Stack>
          </Card>
        </Stack>
      </LayoutPage>
      {/* RENDER ALL MODALS */}
      <ModalAiSettings opened={aiSettingsOpened} onClose={closeAiSettings} />
      <ModalBackupRestore
        opened={backupRestoreOpened}
        onClose={closeBackupRestore}
      />
      <ModalManageLabels
        opened={manageLabelsOpened}
        onClose={closeManageLabels}
      />
      <ModalExportSettings
        opened={exportSettingsOpened}
        onClose={closeExportSettings}
      />
      {/* ++ ADDED: Render the new modal for managing custom fields. */}
      <ModalCustomField
        opened={manageCustomFieldsOpened}
        onClose={closeManageCustomFields}
      />
    </>
  )
}

export default PageSettings
