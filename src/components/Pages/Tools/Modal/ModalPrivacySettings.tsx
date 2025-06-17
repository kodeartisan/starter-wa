// src/components/Pages/Tools/Modal/ModalPrivacySettings.tsx
import Modal from '@/components/Modal/Modal'
import { Setting } from '@/constants'
import { Divider, Group, Stack, Switch, Text, Title } from '@mantine/core'
import { useStorage } from '@plasmohq/storage/hook'
import React, { useEffect, useState } from 'react'

// Define the component's props interface, expecting modal controllers from the parent.
interface Props {
  opened: boolean
  onClose: () => void
}

/**
 * @component ModalPrivacySettings
 * @description A modal for managing all content blurring and privacy settings.
 * @param {boolean} opened - Controls whether the modal is visible.
 * @param {function} onClose - Callback function to close the modal.
 */
const ModalPrivacySettings: React.FC<Props> = ({ opened, onClose }) => {
  // State management for all privacy switches using the useStorage hook.
  const [blurProfilePictures, setBlurProfilePictures] = useStorage(
    Setting.BLUR_PROFILE_PICTURES,
    false,
  )
  const [blurMessages, setBlurMessages] = useStorage(
    Setting.BLUR_MESSAGES,
    false,
  )
  const [blurUserGroupNames, setBlurUserGroupNames] = useStorage(
    Setting.BLUR_USER_GROUP_NAMES,
    false,
  )
  const [blurRecentMessages, setBlurRecentMessages] = useStorage(
    Setting.BLUR_RECENT_MESSAGES,
    false,
  )
  const [allSwitchesEnabled, setAllSwitchesEnabled] = useState(false)

  // Effect to sync the "Blur Everything" switch with the individual switches.
  useEffect(() => {
    if (!opened) return
    const allEnabled =
      blurProfilePictures &&
      blurMessages &&
      blurUserGroupNames &&
      blurRecentMessages
    setAllSwitchesEnabled(allEnabled)
  }, [
    blurProfilePictures,
    blurMessages,
    blurUserGroupNames,
    blurRecentMessages,
    opened,
  ])

  /**
   * @description Toggles all privacy settings on or off.
   * @param {boolean} checked - The new state for all switches.
   */
  const handleToggleAll = async (checked: boolean) => {
    setAllSwitchesEnabled(checked)
    await Promise.all([
      setBlurProfilePictures(checked),
      setBlurMessages(checked),
      setBlurUserGroupNames(checked),
      setBlurRecentMessages(checked),
    ])
  }

  /**
   * @description Handles changes for an individual privacy switch.
   * @param setter - The `useStorage` setter function for the specific setting.
   * @param checked - The new state of the switch.
   */
  const handleIndividualSwitchChange = async (
    setter: (value: boolean) => Promise<void>,
    checked: boolean,
  ) => {
    await setter(checked)
    if (!checked) {
      setAllSwitchesEnabled(false)
    }
  }

  // The list of individual privacy options.
  const privacyOptions = [
    {
      label: 'Profile Pictures',
      description: 'Blur all contact and group profile pictures.',
      checked: blurProfilePictures,
      setter: setBlurProfilePictures,
    },
    {
      label: 'User/Group Names',
      description: 'Blur names in the chat list and chat header.',
      checked: blurUserGroupNames,
      setter: setBlurUserGroupNames,
    },
    {
      label: 'Recent Messages',
      description: 'Blur the last message preview in the chat list.',
      checked: blurRecentMessages,
      setter: setBlurRecentMessages,
    },
    {
      label: 'Messages',
      description: 'Blur all messages in the active chat view.',
      checked: blurMessages,
      setter: setBlurMessages,
    },
  ]

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack p="md">
        <Title order={3}>Privacy Settings</Title>
        <Text c="dimmed" size="sm">
          Enhance your privacy by blurring different parts of the WhatsApp
          interface.
        </Text>
        <Divider my="sm" />
        <Stack gap="lg">
          <Group justify="space-between">
            <Text fw={500}>Blur Everything</Text>
            <Switch
              aria-label="Toggle all privacy settings"
              checked={allSwitchesEnabled}
              onChange={async (event) => {
                await handleToggleAll(event.currentTarget.checked)
              }}
            />
          </Group>
          <Divider my="sm" />
          {privacyOptions.map((option, index) => (
            <Group justify="space-between" key={index} wrap="nowrap">
              <Stack gap={0}>
                <Text fw={500}>{option.label}</Text>
                <Text size="xs" c="dimmed">
                  {option.description}
                </Text>
              </Stack>
              <Switch
                aria-label={`Toggle ${option.label}`}
                checked={option.checked}
                onChange={async (event) => {
                  await handleIndividualSwitchChange(
                    option.setter,
                    event.currentTarget.checked,
                  )
                }}
              />
            </Group>
          ))}
        </Stack>
      </Stack>
    </Modal>
  )
}

export default ModalPrivacySettings
