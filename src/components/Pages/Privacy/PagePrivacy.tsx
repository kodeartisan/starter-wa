import LayoutPage from '@/components/Layout/LayoutPage'
import { Setting } from '@/constants'
import { Group, Stack, Switch, Text } from '@mantine/core'
import { useStorage } from '@plasmohq/storage/hook'
import React, { useEffect, useState } from 'react'

const PagePrivacy: React.FC = () => {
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

  useEffect(() => {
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
  ])

  const handleToggleAll = async (checked: boolean) => {
    setAllSwitchesEnabled(checked)
    await setBlurProfilePictures(checked)
    await setBlurMessages(checked)
    await setBlurUserGroupNames(checked)
    await setBlurRecentMessages(checked)
  }

  const handleIndividualSwitchChange = async (
    setter: (value: boolean) => Promise<void>,
    checked: boolean,
  ) => {
    await setter(checked)
    // If this switch is being turned off, "Toggle All" must also be off
    if (!checked) {
      setAllSwitchesEnabled(false)
    } else {
      // If this switch is being turned on, check if all others are also on
      // We need to access the latest values from storage or other state hooks if they are not immediately updated
      // For simplicity, we rely on the useEffect to correctly set the allSwitchesEnabled state
      // after individual states are updated.
      // To be more precise, you might need to fetch all values again here before setting allSwitchesEnabled.
      // However, the useEffect should handle this reconciliation.
    }
  }

  return (
    <LayoutPage title="Privacy" width={450}>
      <Stack>
        <Group justify="space-between">
          <Text fw={500}>All</Text>
          <Switch
            checked={allSwitchesEnabled}
            onChange={async (event) => {
              await handleToggleAll(event.currentTarget.checked)
            }}
          />
        </Group>

        <Group justify="space-between">
          <Text fw={500}>Profile Pictures</Text>
          <Switch
            checked={blurProfilePictures}
            onChange={async (event) => {
              await handleIndividualSwitchChange(
                setBlurProfilePictures,
                event.currentTarget.checked,
              )
            }}
          />
        </Group>
        <Group justify="space-between">
          <Text fw={500}>Messages</Text>
          <Switch
            checked={blurMessages}
            onChange={async (event) => {
              await handleIndividualSwitchChange(
                setBlurMessages,
                event.currentTarget.checked,
              )
            }}
          />
        </Group>
        <Group justify="space-between">
          <Text fw={500}>User/Group Names</Text>
          <Switch
            checked={blurUserGroupNames}
            onChange={async (event) => {
              await handleIndividualSwitchChange(
                setBlurUserGroupNames,
                event.currentTarget.checked,
              )
            }}
          />
        </Group>
        <Group justify="space-between">
          <Text fw={500}>Recent Messages</Text>
          <Switch
            checked={blurRecentMessages}
            onChange={async (event) => {
              await handleIndividualSwitchChange(
                setBlurRecentMessages,
                event.currentTarget.checked,
              )
            }}
          />
        </Group>
      </Stack>
    </LayoutPage>
  )
}

export default PagePrivacy
