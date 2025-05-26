import ModalCreateUpdateLabel from '@/components/Label/ModalCreateUpdateLabel'
import useWa from '@/hooks/useWa'
import db, { type Label } from '@/libs/db'
import theme from '@/libs/theme'
import style from '@/utils/style'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Box,
  Button,
  Group,
  MantineProvider,
  Popover,
  ScrollArea,
  Stack,
  Text,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import $ from 'jquery'
import type {
  PlasmoCSConfig,
  PlasmoGetInlineAnchor,
  PlasmoGetShadowHostId,
} from 'plasmo'
import { useState } from 'react'
import { When } from 'react-if'

export const getShadowHostId: PlasmoGetShadowHostId = () => `crm-header`

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
}

export const getStyle = () => {
  const $style = document.createElement('style')
  $style.textContent = style.generate()
  return $style
}

export const getInlineAnchor: PlasmoGetInlineAnchor = async () => ({
  element: $('div[class="x78zum5 xdt5ytf x5yr21d"]')[0],
  insertPosition: 'afterbegin',
})

const Header = () => {
  const wa = useWa()
  const labels = useLiveQuery(() => db.labels.toArray())
  const [showModalLabel, modalLabel] = useDisclosure(false)
  const [dataEditLabel, setDataEditLabel] = useState(null)

  const handleFilterChat = async (label: Label) => {
    if (label.custom) {
      await wa.chat.setChatList('custom', label.numbers)
      return
    }
    await wa.chat.setChatList(label.value)
  }

  const handleLableShowHide = async (label: Label) => {
    await db.labels.update(label.id, { show: label.show ? 0 : 1 })
  }

  const handleDeleteLabel = async (label: Label) => {
    await db.labels.delete(label.id)
  }

  const renderLabel = (label: Label) => {
    return (
      <When condition={label.show} key={label.id}>
        <Button
          size="compact-sm"
          variant="light"
          radius={'md'}
          onClick={() => handleFilterChat(label)}
          mr={'sm'}
        >
          {label.label}
        </Button>
      </When>
    )
  }

  const renderLabelAdjustment = (label: Label) => {
    return (
      <Group justify="space-between" key={`adjustment-${label.id}`}>
        <Text>{label.label}</Text>
        <Group gap={1}>
          <ActionIcon
            variant="transparent"
            onClick={async () => await handleLableShowHide(label)}
          >
            <Icon
              fontSize={18}
              icon={label.show ? 'tabler:eye' : 'tabler:eye-closed'}
            />
          </ActionIcon>

          <ActionIcon
            variant="transparent"
            color={label.custom ? 'red' : 'gray'}
            onClick={() => handleDeleteLabel(label)}
          >
            <Icon fontSize={18} icon={'tabler:trash'} />
          </ActionIcon>
        </Group>
      </Group>
    )
  }

  return (
    <>
      <MantineProvider
        theme={theme}
        cssVariablesSelector="div.plasmo-csui-container"
        getRootElement={() =>
          document
            .getElementById('crm-header')
            ?.shadowRoot?.querySelector('div.plasmo-csui-container') ||
          undefined
        }
      >
        <Group
          style={{
            backgroundColor: '#ffffff',
            borderBottom: '1px solid var(--mantine-color-gray-3)',
          }}
          w={'100%'}
          px="lg"
          pt={12}
          pb={13}
          justify="space-between"
        >
          <ScrollArea w={'80%'}>
            <Box
              w={'100%'}
              style={{
                textWrap: 'nowrap',
              }}
            >
              {labels?.map(renderLabel)}
            </Box>
          </ScrollArea>

          <Group mr={60}>
            <ActionIcon variant="transparent" onClick={modalLabel.toggle}>
              <Icon fontSize={22} icon={'tabler:plus'} />
            </ActionIcon>
            <Popover width={300} position="left">
              <Popover.Target>
                <ActionIcon variant="transparent">
                  <Icon fontSize={22} icon={'tabler:adjustments-alt'} />
                </ActionIcon>
              </Popover.Target>
              <Popover.Dropdown>
                <ScrollArea h={300}>
                  <Stack gap={'xs'}>{labels?.map(renderLabelAdjustment)}</Stack>
                </ScrollArea>
              </Popover.Dropdown>
            </Popover>
          </Group>
        </Group>
        <ModalCreateUpdateLabel
          opened={showModalLabel}
          data={dataEditLabel}
          onClose={modalLabel.close}
        />
      </MantineProvider>
    </>
  )
}

export default Header
