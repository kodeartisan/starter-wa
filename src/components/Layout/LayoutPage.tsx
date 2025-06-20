import useLicense from '@/hooks/useLicense'
import { useAppStore } from '@/stores/app'
import env from '@/utils/env'
import toast from '@/utils/toast'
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
import classes from './LayoutPage.module.css'

interface Props {
  width?: StyleProp<React.CSSProperties['width']> | null
  height?: StyleProp<React.CSSProperties['height']> | null
  p?: StyleProp<MantineSpacing>
  title?: string | null
  children: React.ReactNode
}

const LayoutPage: React.FC<Props> = ({
  width = 720,
  height = 555,
  p = 'md',
  children,
  title = null,
}: Props) => {
  const license = useLicense()
  const { isLoading } = useAppStore()

  const renderBody = () => {
    if (isLoading) {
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
          <Button
            onClick={() => {
              toast.success('oke')
            }}
          ></Button>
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
              {title ? title : packageJson.displayName}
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

        <ScrollArea h={'92vh'}>{renderBody()}</ScrollArea>
      </Stack>
    </>
  )
}

export default LayoutPage
