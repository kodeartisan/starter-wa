// src/components/Pages/Settings/PageSettings.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import { Media, Status } from '@/constants'
import db from '@/libs/db'
// ++ ADDED: Import the new toast utility.
import toast from '@/utils/toast'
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
import { useDisclosure } from '@mantine/hooks'
import React, { useState } from 'react'
import ModalCustomField from '../MyContact/Modal/ModalCustomField'
import ModalAiSettings from './Modal/ModalAiSettings'
import ModalBackupRestore from './Modal/ModalBackupRestore'
import ModalExportSettings from './Modal/ModalExportSettings'
import ModalManageLabels from './Modal/ModalManageLabels'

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
            {' '}
            {description}{' '}
          </Text>
        </div>
      </Group>
    </UnstyledButton>
  )
}

const PageSettings: React.FC = () => {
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
  const [
    manageCustomFieldsOpened,
    { open: openManageCustomFields, close: closeManageCustomFields },
  ] = useDisclosure(false)
  const [isCleaning, setIsCleaning] = useState(false)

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

          // ++ MODIFIED: Replaced alert with a toast notification.
          if (finishedBroadcasts.length === 0) {
            toast.info('No broadcast history to clear.')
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
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.success('Broadcast history has been cleared successfully.')
    } catch (error) {
      console.error('Failed to clear broadcast history:', error)
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.error('An error occurred while clearing broadcast history.')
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
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.success('All contacts and their related data have been cleared.')
    } catch (error) {
      console.error('Failed to clear all contacts:', error)
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.error('An error occurred while clearing contacts.')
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
        // ++ MODIFIED: Replaced alert with a toast notification.
        if (rules.length === 0) {
          toast.info('No chatbot rules to clear.')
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
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.success('All chatbot rules have been cleared.')
    } catch (error) {
      console.error('Failed to clear chatbot rules:', error)
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.error('An error occurred while clearing chatbot rules.')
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
        // ++ MODIFIED: Replaced alert with a toast notification.
        if (replies.length === 0) {
          toast.info('No quick replies to clear.')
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
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.success('All quick reply templates have been cleared.')
    } catch (error) {
      console.error('Failed to clear quick replies:', error)
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.error('An error occurred while clearing quick replies.')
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
        // ++ MODIFIED: Replaced alert with a toast notification.
        if (statuses.length === 0) {
          toast.info('No status history to clear.')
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
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.success('All status history has been cleared.')
    } catch (error) {
      console.error('Failed to clear status history:', error)
      // ++ MODIFIED: Replaced alert with a toast notification.
      toast.error('An error occurred while clearing status history.')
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
        {
          label: 'Manage Custom Fields',
          description:
            'Create, edit, and manage custom data fields for your contacts.',
          icon: 'tabler:list-details',
          onClick: openManageCustomFields,
        },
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
          {settingCategories.map((category) => (
            <Card withBorder radius="md" key={category.category}>
              <Stack gap="xs">
                <Title order={4}>{category.category}</Title>
                <Text size="sm" c="dimmed">
                  {' '}
                  {category.description}{' '}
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

          <Card withBorder radius="md">
            <Stack gap="xs">
              <Title order={4}>Data & Storage Management</Title>
              <Text size="sm" c="dimmed">
                {' '}
                Manage data backups, restores, and export configurations.{' '}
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
                  {' '}
                  Danger Zone{' '}
                </Title>
              </Group>
              <Text size="sm" c="dimmed">
                {' '}
                These actions are destructive and cannot be undone. Please
                proceed with caution.{' '}
              </Text>
              <Divider my="xs" />
              <Stack gap={0}>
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
      <ModalCustomField
        opened={manageCustomFieldsOpened}
        onClose={closeManageCustomFields}
      />
    </>
  )
}

export default PageSettings
