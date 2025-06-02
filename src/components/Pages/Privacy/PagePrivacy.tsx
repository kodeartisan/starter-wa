import LayoutPage from '@/components/Layout/LayoutPage'
import { Setting } from '@/constants'
import { Group, Stack, Switch, Text } from '@mantine/core'
import { useStorage } from '@plasmohq/storage/hook'
import React, { useEffect } from 'react'

const PagePrivacy: React.FC = () => {
  const [blurProfilePictures, setBlurProfilePictures] = useStorage(
    Setting.BLUR_PROFILE_PICTURES,
  )
  const [blurMessages, setBlurMessages] = useStorage(Setting.BLUR_MESSAGES)
  const [blurUserGroupNames, setBlurUserGroupNames] = useStorage(
    Setting.BLUR_USER_GROUP_NAMES,
  )
  const [blurRecentMessages, setBlurRecentMessages] = useStorage(
    Setting.BLUR_RECENT_MESSAGES,
  )

  return (
    <LayoutPage title="Privacy" width={450}>
      <Stack>
        <Group justify="space-between">
          <Text fw={500}>Profile Pictures</Text>
          <Switch
            checked={blurProfilePictures}
            onChange={async (event) => {
              await setBlurProfilePictures(event.currentTarget.checked)
            }}
          />
        </Group>
        <Group justify="space-between">
          <Text fw={500}>Messages</Text>
          <Switch
            checked={blurMessages}
            onChange={async (event) => {
              await setBlurMessages(event.currentTarget.checked)
            }}
          />
        </Group>
        <Group justify="space-between">
          <Text fw={500}>User/Group Names</Text>
          <Switch
            checked={blurUserGroupNames}
            onChange={async (event) => {
              await setBlurUserGroupNames(event.currentTarget.checked)
            }}
          />
        </Group>
        <Group justify="space-between">
          <Text fw={500}>Recent Messages</Text>
          <Switch
            checked={blurRecentMessages}
            onChange={async (event) => {
              await setBlurRecentMessages(event.currentTarget.checked)
            }}
          />
        </Group>
      </Stack>
    </LayoutPage>
  )
}

export default PagePrivacy
