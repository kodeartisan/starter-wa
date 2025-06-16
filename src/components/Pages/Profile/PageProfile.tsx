// src/components/Pages/Profile/PageProfile.tsx
import LayoutPage from '@/components/Layout/LayoutPage'
import useLicense from '@/hooks/useLicense'
import { useAppStore } from '@/stores/app'
import { showModalActivation, showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  Badge,
  Button,
  Card,
  Divider,
  Group,
  rem,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import React from 'react'
import { When } from 'react-if'
// ++ ADDED: Import package.json to access version information.
import packageJson from '../../../../package.json'

const PageProfile: React.FC = () => {
  const license = useLicense()
  const { profile } = useAppStore()

  const handleDeactivate = async () => {
    if (
      confirm(
        'Are you sure you want to deactivate your license on this device?',
      )
    ) {
      await license.deactivate()
    }
  }

  const handleUpgrade = () => {
    showModalUpgrade()
  }

  const handleActivate = () => {
    showModalActivation()
  }

  // Helper component for displaying profile info items
  const InfoItem = ({
    icon,
    label,
    value,
  }: {
    icon: string
    label: string
    value: React.ReactNode
  }) => (
    <Group wrap="nowrap" gap="lg">
      <ThemeIcon variant="light" size={36} radius="md">
        <Icon icon={icon} fontSize={20} />
      </ThemeIcon>
      <div>
        <Text size="xs" c="dimmed">
          {label}
        </Text>
        <Text size="sm" fw={500}>
          {value || '-'}
        </Text>
      </div>
    </Group>
  )

  return (
    <LayoutPage title="My Profile">
      <Stack p="md" gap="lg">
        {/* Profile Header */}
        <Card withBorder radius="md" p="md">
          <Group wrap="nowrap">
            <ThemeIcon size={rem(50)} radius="50%" variant="light">
              <Icon icon="tabler:user-circle" fontSize={rem(48)} />
            </ThemeIcon>
            <Stack gap={0}>
              <Title order={3}>{profile?.name || 'User Profile'}</Title>
              <Text c="dimmed">{profile?.number}</Text>
            </Stack>
          </Group>
        </Card>

        {/* Account Details */}
        <Card withBorder radius="md" p="md">
          <Stack>
            <Title order={5}>Account Details</Title>
            <Divider />
            <InfoItem
              icon="tabler:device-mobile"
              label="Number"
              value={profile?.number}
            />
            <InfoItem
              icon="tabler:map-pin"
              label="Country"
              value={profile?.country}
            />
            <InfoItem
              icon="tabler:building-store"
              label="Account Type"
              value={profile?.type}
            />
            {/* ++ MODIFIED: Added InfoItem to display the application version. */}
            {/* This provides essential diagnostic information for support. */}
            <InfoItem
              icon="tabler:info-circle"
              label="App Version"
              value={packageJson.version}
            />
          </Stack>
        </Card>

        {/* License Details */}
        <Card withBorder radius="md" p="md">
          <Stack>
            <Group justify="space-between">
              <Title order={5}>License Status</Title>
              <Badge
                color={license.isPro() ? 'teal' : 'gray'}
                size="lg"
                variant="filled"
              >
                {license.isPro() ? 'Pro' : 'Free'}
              </Badge>
            </Group>
            <Divider />
            <Text size="sm" c="dimmed">
              {license.isPro()
                ? 'Thank you for being a Pro user! You have access to all features.'
                : 'Upgrade to Pro to unlock all features, including scheduling, media messages, and unlimited use.'}
            </Text>
            <Group justify="flex-end" mt="md">
              <When condition={license.isFree()}>
                <Button
                  onClick={handleUpgrade}
                  color="teal"
                  leftSection={<Icon icon="tabler:crown" fontSize={18} />}
                >
                  Upgrade to Pro
                </Button>
                <Button
                  onClick={handleActivate}
                  variant="outline"
                  leftSection={<Icon icon="tabler:key" fontSize={18} />}
                >
                  Activate License
                </Button>
              </When>
              <When condition={license.isPro()}>
                <Button
                  onClick={handleDeactivate}
                  color="red"
                  variant="light"
                  leftSection={<Icon icon="tabler:key-off" fontSize={18} />}
                >
                  Deactivate License
                </Button>
              </When>
            </Group>
          </Stack>
        </Card>

        {/* ++ START: Added data privacy guarantee section */}
        {/* This new card explicitly states the privacy policy to reassure users. */}
        {/* It's designed to build trust by being upfront about data security. */}
        <Card withBorder radius="md" p="md">
          <Stack>
            <Group justify="space-between">
              <Title order={5}>Data Privacy Guarantee</Title>
              <ThemeIcon variant="light" color="teal">
                <Icon icon="tabler:shield-check" fontSize={20} />
              </ThemeIcon>
            </Group>
            <Divider />
            <Text size="sm" c="dimmed">
              All your data (contacts, messages, etc.) is stored only on your
              computer and is never sent to our servers. You have 100% control
              over your data.
            </Text>
          </Stack>
        </Card>
        {/* ++ END: Added data privacy guarantee section */}
      </Stack>
    </LayoutPage>
  )
}

export default PageProfile
