import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import { useAppStore } from '@/stores/app'
import env from '@/utils/env'
import { closePage } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Group,
  Loader,
  ScrollArea,
  Stack,
  Text,
  Title,
  type MantineSpacing,
  type StyleProp,
} from '@mantine/core'
import icon from 'data-base64:../../../assets/icon.png'
import { When } from 'react-if'
import packageJson from '../../../package.json'
import Alert from '../Alert/Alert'
import classes from './LayoutPage.module.css'

interface Props {
  width?: StyleProp<React.CSSProperties['width']> | null
  height?: StyleProp<React.CSSProperties['height']> | null
  p?: StyleProp<MantineSpacing>
  children: React.ReactNode
}

const LayoutPage: React.FC<Props> = ({
  width = 750,
  height = 500,
  p = 'md',
  children,
}: Props) => {
  const license = useLicense()

  const { isReady } = useWa()

  const renderBody = () => {
    if (!isReady) {
      return (
        <Stack justify="center" align="center" h={height}>
          <Loader />
        </Stack>
      )
    }
    return (
      <Stack p={p} w={width}>
        {children}
      </Stack>
    )
  }

  return (
    <>
      <Stack w={width} gap={0}>
        <Group
          justify="space-between"
          className={classes.header}
          px={'md'}
          py={'xs'}
        >
          <Group gap={6}>
            <img
              width={35}
              height={35}
              src={icon}
              style={{
                borderRadius: 10,
              }}
            />
            <Title order={3} ml={2}>
              {packageJson.displayName}
            </Title>
            <When condition={license.isPro() && env.isProduction()}>
              <Button
                radius={'lg'}
                size="compact-sm"
                variant="outline"
                px={'sm'}
              >
                <Text fw={500}>Pro</Text>
              </Button>
            </When>
          </Group>
          <Group>
            <ActionIcon variant="transparent" color="red" onClick={closePage}>
              <Icon icon="tabler:x" />
            </ActionIcon>
          </Group>
        </Group>
        <ScrollArea h={'92vh'}>
          <When condition={license.isFree()}>
            <Alert>
              <Text size="sm" fw={500}>
                Limited to 10 contacts in the free version. Go unlimited —
                Upgrade now!
              </Text>
            </Alert>
          </When>
          {renderBody()}
        </ScrollArea>
      </Stack>
    </>
  )
}

export default LayoutPage
